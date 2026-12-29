use aether_app::AppState;
use aether_core::{ClipKind, EditorCommand, Motion, Project, Transition};
use eframe::egui::{self, Color32, CornerRadius, Margin, RichText, Stroke, Vec2};
use std::fs;
use std::path::Path;
use std::time::Instant;

const BG_DARK: Color32 = Color32::from_rgb(11, 13, 16);
const PANEL_BG: Color32 = Color32::from_rgb(19, 22, 27);
const SURFACE_BG: Color32 = Color32::from_rgb(24, 28, 34);
const BORDER_COL: Color32 = Color32::from_rgb(38, 45, 56);
const ACCENT: Color32 = Color32::from_rgb(35, 99, 245);
const ACCENT_SOFT: Color32 = Color32::from_rgb(125, 168, 255);
const TEXT_MUTED: Color32 = Color32::from_rgb(147, 155, 168);

struct AetherGui {
    state: AppState,
    selected_idx: usize,
    left_tab: LeftTab,
    script_input: String,
    ai_prompt: String,
    status: String,
    is_playing: bool,
    play_time: f64,
    last_tick: Instant,
    agent_log: Vec<String>,
}

#[derive(PartialEq)]
enum LeftTab {
    Clips,
    Script,
}

impl AetherGui {
    fn new(cc: &eframe::CreationContext<'_>) -> Self {
        let mut visuals = egui::Visuals::dark();
        visuals.panel_fill = PANEL_BG;
        visuals.window_fill = PANEL_BG;
        visuals.extreme_bg_color = BG_DARK;
        visuals.widgets.noninteractive.bg_fill = SURFACE_BG;
        visuals.widgets.inactive.bg_fill = SURFACE_BG;
        visuals.widgets.hovered.bg_fill = Color32::from_rgb(34, 41, 52);
        visuals.widgets.active.bg_fill = ACCENT;
        visuals.selection.bg_fill = ACCENT;
        visuals.widgets.noninteractive.fg_stroke = Stroke::new(1.0, Color32::WHITE);
        cc.egui_ctx.set_visuals(visuals);

        let demo = Project::demo();
        let default_script = "In nineteen eleven, the Louvre Museum in Paris was closed for cleaning. \
            For twenty-eight hours, nobody noticed the empty nails. \
            Two years later, a letter arrived in Florence offering to return the painting.";

        Self {
            state: AppState::new(demo),
            selected_idx: 0,
            left_tab: LeftTab::Clips,
            script_input: default_script.to_string(),
            ai_prompt: String::new(),
            status: "Ready · Rust native engine (aether-app)".to_string(),
            is_playing: false,
            play_time: 0.0,
            last_tick: Instant::now(),
            agent_log: vec![
                "Try: \"split shot 1\", \"fade all\", \"set all to 3s\", or \"black and white\"".to_string(),
            ],
        }
    }

    fn run_ai(&mut self) {
        let prompt = self.ai_prompt.trim().to_string();
        if prompt.is_empty() {
            return;
        }
        match self.state.apply_ai_prompt(&prompt, self.selected_idx) {
            Ok((proj, count)) => {
                if count > 0 {
                    let msg = format!("✓ \"{}\" → {} edit(s) applied", prompt, count);
                    self.agent_log.push(msg.clone());
                    self.status = msg;
                    self.selected_idx = self.selected_idx.min(proj.clips.len().saturating_sub(1));
                } else {
                    let msg = format!("No matching command for \"{}\"", prompt);
                    self.agent_log.push(msg.clone());
                    self.status = msg;
                }
                self.ai_prompt.clear();
            }
            Err(e) => {
                self.status = format!("Error: {}", e);
            }
        }
    }
}

impl eframe::App for AetherGui {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        let now = Instant::now();
        let dt = now.duration_since(self.last_tick).as_secs_f64().min(0.1);
        self.last_tick = now;

        let mut project = self.state.get_project();
        let total = project.total_duration().max(0.1);

        if self.is_playing {
            self.play_time += dt;
            if self.play_time >= total {
                self.play_time = 0.0;
                self.is_playing = false;
            } else if let Some(idx) = project
                .clips
                .iter()
                .position(|c| self.play_time >= c.start && self.play_time < c.end)
            {
                self.selected_idx = idx;
            }
            ctx.request_repaint();
        }

        // Top Bar
        egui::TopBottomPanel::top("top_bar")
            .exact_height(46.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::symmetric(12, 8)).stroke(Stroke::new(1.0, BORDER_COL)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.colored_label(ACCENT, RichText::new("▲").size(16.0).strong());
                    ui.label(RichText::new("aether").size(16.0).strong());
                    ui.separator();
                    ui.label(RichText::new(&project.title).color(TEXT_MUTED).size(13.0));
                    ui.label(RichText::new(format!("{:.1}s · {} clips", total, project.clips.len())).color(ACCENT_SOFT).monospace().size(11.5));

                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        if ui
                            .add(egui::Button::new(RichText::new("Render 1080p MP4").strong().color(Color32::WHITE)).fill(ACCENT).corner_radius(CornerRadius::same(6)))
                            .clicked()
                        {
                            let out = Path::new("/tmp/aether_gui_render.mp4");
                            match self.state.render_mp4(out) {
                                Ok(_) => self.status = "Rendered /tmp/aether_gui_render.mp4 ✓".to_string(),
                                Err(e) => self.status = format!("Render failed: {}", e),
                            }
                        }

                        if ui.button("Credits").clicked() {
                            let text = self.state.export_credits();
                            let _ = fs::write("/tmp/aether_credits.txt", text);
                            self.status = "Exported /tmp/aether_credits.txt".to_string();
                        }

                        if ui.button("SRT").clicked() {
                            let text = self.state.export_srt();
                            let _ = fs::write("/tmp/aether_captions.srt", text);
                            self.status = "Exported /tmp/aether_captions.srt".to_string();
                        }

                        if ui.button("Redo").clicked() {
                            let (p, ok) = self.state.redo();
                            if ok {
                                project = p;
                                self.status = "Redid edit".to_string();
                            }
                        }

                        if ui.button("Undo").clicked() {
                            let (p, ok) = self.state.undo();
                            if ok {
                                project = p;
                                self.selected_idx = self.selected_idx.min(project.clips.len().saturating_sub(1));
                                self.status = "Undid edit".to_string();
                            }
                        }
                    });
                });
            });

        // Bottom Multi-Track Timeline
        egui::TopBottomPanel::bottom("timeline")
            .exact_height(132.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::symmetric(12, 8)).stroke(Stroke::new(1.0, BORDER_COL)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    let play_label = if self.is_playing { "⏸ Pause" } else { "▶ Play" };
                    if ui
                        .add(egui::Button::new(play_label).fill(ACCENT).corner_radius(CornerRadius::same(12)))
                        .clicked()
                    {
                        self.is_playing = !self.is_playing;
                    }

                    let mut t = self.play_time;
                    if ui
                        .add(egui::Slider::new(&mut t, 0.0..=total).show_value(false))
                        .changed()
                    {
                        self.play_time = t;
                        if let Some(idx) = project.clips.iter().position(|c| t >= c.start && t < c.end) {
                            self.selected_idx = idx;
                        }
                    }

                    ui.label(RichText::new(format!("{:.1}s / {:.1}s", self.play_time, total)).monospace().size(11.5).color(TEXT_MUTED));
                });

                ui.add_space(6.0);

                // Proportional clip blocks
                let avail_w = ui.available_width().max(200.0);
                ui.horizontal(|ui| {
                    ui.spacing_mut().item_spacing.x = 4.0;
                    for (idx, clip) in project.clips.iter().enumerate() {
                        let frac = (clip.duration() / total) as f32;
                        let w = (avail_w * frac - 4.0).max(52.0);
                        let active = idx == self.selected_idx;
                        let fill = if active {
                            Color32::from_rgb(28, 59, 130)
                        } else if matches!(clip.kind, ClipKind::Map) {
                            Color32::from_rgb(22, 37, 56)
                        } else if matches!(clip.kind, ClipKind::TitleCard) {
                            Color32::from_rgb(33, 28, 46)
                        } else {
                            SURFACE_BG
                        };
                        let stroke_col = if active { ACCENT_SOFT } else { BORDER_COL };

                        let (rect, resp) = ui.allocate_exact_size(Vec2::new(w, 54.0), egui::Sense::click());
                        ui.painter().rect(rect, CornerRadius::same(6), fill, Stroke::new(1.5, stroke_col), egui::StrokeKind::Inside);
                        ui.painter().text(
                            rect.left_top() + Vec2::new(8.0, 8.0),
                            egui::Align2::LEFT_TOP,
                            format!("{:02} · {:.1}s", idx + 1, clip.duration()),
                            egui::FontId::monospace(10.5),
                            if active { ACCENT_SOFT } else { TEXT_MUTED },
                        );
                        let label: String = clip.subtitle.chars().take(16).collect();
                        ui.painter().text(
                            rect.left_bottom() + Vec2::new(8.0, -8.0),
                            egui::Align2::LEFT_BOTTOM,
                            label,
                            egui::FontId::proportional(11.5),
                            Color32::WHITE,
                        );
                        if resp.clicked() {
                            self.selected_idx = idx;
                            self.play_time = clip.start;
                        }
                    }
                });

                ui.add_space(4.0);
                ui.label(RichText::new(&self.status).size(11.0).color(TEXT_MUTED));
            });

        // Left Panel: Clips / Script Planner
        egui::SidePanel::left("left_panel")
            .exact_width(260.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::same(10)).stroke(Stroke::new(1.0, BORDER_COL)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.selectable_value(&mut self.left_tab, LeftTab::Clips, "Clips");
                    ui.selectable_value(&mut self.left_tab, LeftTab::Script, "Script Planner");
                });
                ui.separator();

                if self.left_tab == LeftTab::Clips {
                    egui::ScrollArea::vertical().show(ui, |ui| {
                        for (idx, clip) in project.clips.iter().enumerate() {
                            let active = idx == self.selected_idx;
                            let resp = ui.selectable_label(
                                active,
                                format!("{:02} · {} ({:.1}s)\n{}", idx + 1, clip.subtitle, clip.duration(), clip.text.chars().take(42).collect::<String>()),
                            );
                            if resp.clicked() {
                                self.selected_idx = idx;
                                self.play_time = clip.start;
                            }
                            ui.add_space(4.0);
                        }
                    });
                    ui.separator();
                    ui.horizontal(|ui| {
                        if ui.button("Split").clicked() {
                            match self.state.apply_command(EditorCommand::SplitClip { index: self.selected_idx }) {
                                Ok(_) => self.status = format!("Split clip #{}", self.selected_idx + 1),
                                Err(e) => self.status = e.to_string(),
                            }
                        }
                        if ui.button("Delete").clicked() {
                            match self.state.apply_command(EditorCommand::DeleteClip { index: self.selected_idx }) {
                                Ok(p) => {
                                    self.selected_idx = self.selected_idx.min(p.clips.len().saturating_sub(1));
                                    self.status = "Deleted clip".to_string();
                                }
                                Err(e) => self.status = e.to_string(),
                            }
                        }
                    });
                } else {
                    ui.label(RichText::new("Paste script to auto-plan:").size(12.0).color(TEXT_MUTED));
                    ui.add(
                        egui::TextEdit::multiline(&mut self.script_input)
                            .desired_rows(12)
                            .desired_width(f32::INFINITY),
                    );
                    ui.add_space(6.0);
                    if ui
                        .add(egui::Button::new("Plan Storyboard").fill(ACCENT))
                        .clicked()
                    {
                        let p = self.state.load_from_script("Planned Documentary", "true-crime", &self.script_input);
                        self.selected_idx = 0;
                        self.play_time = 0.0;
                        self.left_tab = LeftTab::Clips;
                        self.status = format!("Planned {} clips ({:.1}s)", p.clips.len(), p.total_duration());
                    }
                }
            });

        // Right Panel: AI Co-Editor & Inspector
        egui::SidePanel::right("right_panel")
            .exact_width(290.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::same(10)).stroke(Stroke::new(1.0, BORDER_COL)))
            .show(ctx, |ui| {
                ui.label(RichText::new("AI Co-Editor").strong().color(ACCENT_SOFT));
                ui.horizontal(|ui| {
                    let resp = ui.add(
                        egui::TextEdit::singleline(&mut self.ai_prompt)
                            .hint_text("e.g. split shot 1, fade all...")
                            .desired_width(205.0),
                    );
                    let enter = resp.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter));
                    if ui.button("Run").clicked() || enter {
                        self.run_ai();
                    }
                });

                ui.add_space(4.0);
                egui::ScrollArea::vertical().max_height(85.0).show(ui, |ui| {
                    for line in self.agent_log.iter().rev().take(6) {
                        ui.label(RichText::new(line).size(11.0).color(TEXT_MUTED));
                    }
                });

                ui.separator();

                if let Some(clip) = project.clips.get(self.selected_idx).cloned() {
                    ui.label(RichText::new(format!("Inspector · Clip #{:02}", self.selected_idx + 1)).strong());
                    ui.add_space(4.0);

                    let mut dur = clip.duration();
                    if ui.add(egui::Slider::new(&mut dur, 1.5..=20.0).text("Duration (s)")).changed() {
                        let _ = self.state.apply_command(EditorCommand::SetClipDuration {
                            index: self.selected_idx,
                            duration: dur,
                        });
                    }

                    ui.horizontal(|ui| {
                        ui.label("Motion:");
                        for (m, label) in [
                            (Motion::ZoomIn, "Zoom+"),
                            (Motion::ZoomOut, "Zoom-"),
                            (Motion::PanLeft, "Pan←"),
                            (Motion::PanRight, "Pan→"),
                        ] {
                            if ui.selectable_label(clip.motion == m, label).clicked() {
                                let _ = self.state.apply_command(EditorCommand::SetClipMotion {
                                    index: self.selected_idx,
                                    motion: m,
                                });
                            }
                        }
                    });

                    ui.horizontal(|ui| {
                        ui.label("Transition:");
                        if ui.selectable_label(clip.transition == Transition::Cut, "Cut").clicked() {
                            let _ = self.state.apply_command(EditorCommand::SetTransitionAll {
                                transition: Transition::Cut,
                            });
                        }
                        if ui.selectable_label(clip.transition == Transition::Fade, "Fade").clicked() {
                            let _ = self.state.apply_command(EditorCommand::SetTransitionAll {
                                transition: Transition::Fade,
                            });
                        }
                    });

                    ui.add_space(6.0);
                    ui.label(RichText::new("Color Grade").color(TEXT_MUTED).size(11.5));
                    let mut grade = clip.grade.clone();
                    let b_changed = ui.add(egui::Slider::new(&mut grade.brightness, 0.5..=1.5).text("Brightness")).changed();
                    let c_changed = ui.add(egui::Slider::new(&mut grade.contrast, 0.6..=1.6).text("Contrast")).changed();
                    let s_changed = ui.add(egui::Slider::new(&mut grade.saturation, 0.0..=1.8).text("Saturation")).changed();
                    if b_changed || c_changed || s_changed {
                        let _ = self.state.apply_command(EditorCommand::SetClipGrade {
                            index: self.selected_idx,
                            grade,
                        });
                    }
                }
            });

        // Center Program Preview Stage
        egui::CentralPanel::default()
            .frame(egui::Frame::new().fill(BG_DARK).inner_margin(Margin::same(24)))
            .show(ctx, |ui| {
                ui.vertical_centered(|ui| {
                    let project = self.state.get_project();
                    if let Some(clip) = project.clips.get(self.selected_idx) {
                        let avail = ui.available_size();
                        let target_w = avail.x.min(avail.y * 16.0 / 9.0).max(240.0);
                        let target_h = target_w * 9.0 / 16.0;
                        let (rect, _) = ui.allocate_exact_size(Vec2::new(target_w, target_h), egui::Sense::hover());

                        let base_bg = match clip.kind {
                            ClipKind::Map => Color32::from_rgb(16, 32, 62),
                            ClipKind::TitleCard => Color32::from_rgb(13, 17, 26),
                            ClipKind::Photo | ClipKind::Video => Color32::from_rgb(20, 25, 36),
                        };

                        ui.painter().rect(
                            rect,
                            CornerRadius::same(12),
                            base_bg,
                            Stroke::new(1.5, BORDER_COL),
                            egui::StrokeKind::Inside,
                        );

                        // Badge
                        ui.painter().text(
                            rect.center_top() + Vec2::new(0.0, target_h * 0.28),
                            egui::Align2::CENTER_CENTER,
                            &clip.subtitle,
                            egui::FontId::monospace(14.0),
                            ACCENT_SOFT,
                        );

                        // Main narration / title text
                        ui.painter().text(
                            rect.center(),
                            egui::Align2::CENTER_CENTER,
                            &clip.text,
                            egui::FontId::proportional((target_w * 0.036).clamp(16.0, 28.0)),
                            Color32::WHITE,
                        );

                        // Bottom meta readout
                        let kind_label = match clip.kind {
                            ClipKind::Map => format!("MAP · {}", clip.location.as_deref().unwrap_or("World")),
                            ClipKind::TitleCard => "TITLE CARD".to_string(),
                            ClipKind::Photo => "ARCHIVAL PHOTO".to_string(),
                            ClipKind::Video => "VIDEO CLIP".to_string(),
                        };
                        ui.painter().text(
                            rect.left_bottom() + Vec2::new(16.0, -14.0),
                            egui::Align2::LEFT_BOTTOM,
                            format!("{} · {:.1}s–{:.1}s", kind_label, clip.start, clip.end),
                            egui::FontId::monospace(11.0),
                            TEXT_MUTED,
                        );
                    }
                });
            });
    }
}

fn main() -> eframe::Result<()> {
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_inner_size([1280.0, 760.0])
            .with_min_inner_size([920.0, 580.0])
            .with_title("Aether — Rust Documentary Editor"),
        ..Default::default()
    };
    eframe::run_native(
        "Aether",
        options,
        Box::new(|cc| Ok(Box::new(AetherGui::new(cc)))),
    )
}
