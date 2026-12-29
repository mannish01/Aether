mod pages;

use aether_app::AppState;
use aether_core::{ClipKind, EditorCommand, Motion, Project, Transition};
use eframe::egui::{self, Color32, CornerRadius, Margin, Pos2, RichText, Stroke, Vec2};
use pages::color::show_color_page;
use pages::deliver::{show_deliver_page, DeliverState};
use pages::fairlight::{show_fairlight_page, MixerState};
use std::fs;
use std::time::Instant;

const BG_DARK: Color32 = Color32::from_rgb(11, 13, 16);
const PANEL_BG: Color32 = Color32::from_rgb(19, 22, 27);
const SURFACE_BG: Color32 = Color32::from_rgb(24, 28, 34);
const BORDER_COL: Color32 = Color32::from_rgb(38, 45, 56);
const ACCENT: Color32 = Color32::from_rgb(35, 99, 245);
const ACCENT_SOFT: Color32 = Color32::from_rgb(125, 168, 255);
const TEXT_MUTED: Color32 = Color32::from_rgb(147, 155, 168);

#[derive(PartialEq, Clone, Copy)]
enum Page {
    Edit,
    Color,
    Fairlight,
    Ai,
    Deliver,
}

#[derive(PartialEq)]
enum LeftTab {
    Clips,
    Script,
}

struct AetherGui {
    state: AppState,
    page: Page,
    selected_idx: usize,
    left_tab: LeftTab,
    script_input: String,
    ai_prompt: String,
    status: String,
    is_playing: bool,
    play_time: f64,
    timeline_zoom: f32,
    vertical_preview: bool,
    show_guides: bool,
    v1_locked: bool,
    last_tick: Instant,
    agent_log: Vec<String>,
    mixer: MixerState,
    deliver: DeliverState,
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
        visuals.widgets.noninteractive.fg_stroke = Stroke::new(1.0_f32, Color32::WHITE);
        cc.egui_ctx.set_visuals(visuals);

        let default_script = "In nineteen eleven, the Louvre Museum in Paris was closed for cleaning. \
            For twenty-eight hours, nobody noticed the empty nails. \
            Two years later, a letter arrived in Florence offering to return the painting.";

        Self {
            state: AppState::new(Project::demo()),
            page: Page::Edit,
            selected_idx: 0,
            left_tab: LeftTab::Clips,
            script_input: default_script.to_string(),
            ai_prompt: String::new(),
            status: "Ready · Aether NLE (Edit · Color · Fairlight · AI · Deliver)".to_string(),
            is_playing: false,
            play_time: 0.0,
            timeline_zoom: 1.0,
            vertical_preview: false,
            show_guides: false,
            v1_locked: false,
            last_tick: Instant::now(),
            agent_log: vec![
                "Try: \"split shot 1\", \"fade all\", \"set all to 3s\", \"black and white\", \"add marker\"".to_string(),
            ],
            mixer: MixerState::default(),
            deliver: DeliverState::default(),
        }
    }

    fn run_ai_text(&mut self, raw: &str) {
        let prompt = raw.trim().to_string();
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
            }
            Err(e) => self.status = format!("Error: {}", e),
        }
    }
}

fn format_smpte(sec: f64) -> String {
    let s = sec.max(0.0);
    let mins = (s / 60.0).floor() as u32;
    let secs = (s % 60.0).floor() as u32;
    let frames = ((s % 1.0) * 30.0).floor() as u32;
    format!("00:{:02}:{:02}:{:02}", mins, secs, frames)
}

impl eframe::App for AetherGui {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        let now = Instant::now();
        let dt = now.duration_since(self.last_tick).as_secs_f64().min(0.1);
        self.last_tick = now;

        // Global keyboard shortcuts when not typing in a text input
        if !ctx.wants_keyboard_input() {
            ctx.input(|i| {
                if i.key_pressed(egui::Key::Space) {
                    self.is_playing = !self.is_playing;
                }
                if i.key_pressed(egui::Key::Num1) { self.page = Page::Edit; }
                if i.key_pressed(egui::Key::Num2) { self.page = Page::Color; }
                if i.key_pressed(egui::Key::Num3) { self.page = Page::Fairlight; }
                if i.key_pressed(egui::Key::Num4) { self.page = Page::Ai; }
                if i.key_pressed(egui::Key::Num5) { self.page = Page::Deliver; }
                if i.key_pressed(egui::Key::M) {
                    let _ = self.state.apply_command(EditorCommand::AddMarker {
                        time: self.play_time,
                        label: format!("M@{:.1}s", self.play_time),
                    });
                    self.status = format!("Added marker at {:.1}s", self.play_time);
                }
                if i.key_pressed(egui::Key::S) && !self.v1_locked {
                    if self.state.apply_command(EditorCommand::SplitClip { index: self.selected_idx }).is_ok() {
                        self.status = format!("Split clip #{}", self.selected_idx + 1);
                    }
                }
            });
        }

        let project = self.state.get_project();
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
        } else if self.page == Page::Fairlight {
            ctx.request_repaint();
        }

        // Top Bar
        egui::TopBottomPanel::top("top_bar")
            .exact_height(44.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::symmetric(12, 8)).stroke(Stroke::new(1.0_f32, BORDER_COL)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.colored_label(ACCENT, RichText::new("▲").size(15.0).strong());
                    ui.label(RichText::new("aether").size(15.0).strong());
                    ui.separator();
                    ui.label(RichText::new(&project.title).color(TEXT_MUTED).size(12.5));
                    ui.label(RichText::new(format_smpte(self.play_time)).monospace().size(12.0).color(ACCENT_SOFT));

                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        if ui
                            .add(egui::Button::new(RichText::new("Deliver").strong().color(Color32::WHITE)).fill(ACCENT).corner_radius(CornerRadius::same(6)))
                            .clicked()
                        {
                            self.page = Page::Deliver;
                        }
                        if ui.button("Save JSON").clicked() {
                            if let Ok(json) = serde_json::to_string_pretty(&project) {
                                let _ = fs::write("/tmp/aether_project.json", json);
                                self.status = "Saved /tmp/aether_project.json ✓".to_string();
                            }
                        }
                        if ui.button("Redo").clicked() {
                            let (_, ok) = self.state.redo();
                            if ok { self.status = "Redid edit".to_string(); }
                        }
                        if ui.button("Undo").clicked() {
                            let (p, ok) = self.state.undo();
                            if ok {
                                self.selected_idx = self.selected_idx.min(p.clips.len().saturating_sub(1));
                                self.status = "Undid edit".to_string();
                            }
                        }
                    });
                });
            });

        // Bottom DaVinci Resolve-style Page Switcher
        egui::TopBottomPanel::bottom("page_switcher")
            .exact_height(42.0)
            .frame(egui::Frame::new().fill(Color32::from_rgb(14, 17, 22)).inner_margin(Margin::symmetric(12, 6)).stroke(Stroke::new(1.0_f32, BORDER_COL)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.label(RichText::new(&self.status).size(11.0).color(TEXT_MUTED));
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.spacing_mut().item_spacing.x = 6.0;
                        for (page, label) in [
                            (Page::Deliver, "5 Deliver"),
                            (Page::Ai, "4 AI Agent"),
                            (Page::Fairlight, "3 Fairlight"),
                            (Page::Color, "2 Color"),
                            (Page::Edit, "1 Edit"),
                        ] {
                            let active = self.page == page;
                            if ui
                                .add(
                                    egui::Button::new(RichText::new(label).size(12.0).color(if active { Color32::WHITE } else { TEXT_MUTED }))
                                        .fill(if active { ACCENT } else { SURFACE_BG })
                                        .corner_radius(CornerRadius::same(6)),
                                )
                                .clicked()
                            {
                                self.page = page;
                            }
                        }
                    });
                });
            });

        match self.page {
            Page::Color => {
                egui::CentralPanel::default()
                    .frame(egui::Frame::new().fill(BG_DARK).inner_margin(Margin::same(22)))
                    .show(ctx, |ui| {
                        egui::ScrollArea::vertical().show(ui, |ui| {
                            show_color_page(ui, &self.state, self.selected_idx, &mut self.status);
                        });
                    });
            }
            Page::Fairlight => {
                egui::CentralPanel::default()
                    .frame(egui::Frame::new().fill(BG_DARK).inner_margin(Margin::same(22)))
                    .show(ctx, |ui| {
                        show_fairlight_page(ui, &self.state, &mut self.mixer, self.is_playing, &mut self.status);
                    });
            }
            Page::Ai => {
                egui::CentralPanel::default()
                    .frame(egui::Frame::new().fill(BG_DARK).inner_margin(Margin::same(22)))
                    .show(ctx, |ui| {
                        ui.heading(RichText::new("AI Co-Editor Agent").size(18.0).strong());
                        ui.label(RichText::new("Natural-language single-shot and whole-timeline editing with full Undo/Redo.").color(TEXT_MUTED).size(12.0));
                        ui.add_space(10.0);

                        ui.horizontal_wrapped(|ui| {
                            for chip in [
                                "set all shots to 3s",
                                "fade all clips",
                                "split shot 1",
                                "make monochrome",
                                "zoom out",
                                "add marker here",
                            ] {
                                if ui.button(chip).clicked() {
                                    self.run_ai_text(chip);
                                }
                            }
                        });
                        ui.add_space(10.0);

                        ui.horizontal(|ui| {
                            let resp = ui.add(
                                egui::TextEdit::singleline(&mut self.ai_prompt)
                                    .hint_text("Type an editing command...")
                                    .desired_width(420.0),
                            );
                            let enter = resp.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter));
                            if ui.add(egui::Button::new("Execute").fill(ACCENT)).clicked() || enter {
                                let p = self.ai_prompt.clone();
                                self.ai_prompt.clear();
                                self.run_ai_text(&p);
                            }
                        });

                        ui.add_space(14.0);
                        ui.separator();
                        ui.add_space(8.0);
                        ui.label(RichText::new("Command History").strong().color(TEXT_MUTED));
                        egui::ScrollArea::vertical().show(ui, |ui| {
                            for line in self.agent_log.iter().rev() {
                                ui.label(RichText::new(line).monospace().size(12.0));
                            }
                        });
                    });
            }
            Page::Deliver => {
                egui::CentralPanel::default()
                    .frame(egui::Frame::new().fill(BG_DARK).inner_margin(Margin::same(22)))
                    .show(ctx, |ui| {
                        show_deliver_page(ui, &self.state, &mut self.deliver, &mut self.status);
                    });
            }
            Page::Edit => {
                self.show_edit_page(ctx, &project, total);
            }
        }
    }
}

impl AetherGui {
    fn show_edit_page(&mut self, ctx: &egui::Context, project: &Project, total: f64) {
        // Multi-Track Timeline (Kdenlive / Resolve style)
        egui::TopBottomPanel::bottom("edit_timeline")
            .exact_height(186.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::symmetric(10, 8)).stroke(Stroke::new(1.0_f32, BORDER_COL)))
            .show(ctx, |ui| {
                // Timeline Toolbar
                ui.horizontal(|ui| {
                    let play_label = if self.is_playing { "⏸ Pause" } else { "▶ Play" };
                    if ui.add(egui::Button::new(play_label).fill(ACCENT).corner_radius(CornerRadius::same(10))).clicked() {
                        self.is_playing = !self.is_playing;
                    }
                    if ui.button("Split (S)").clicked() && !self.v1_locked {
                        match self.state.apply_command(EditorCommand::SplitClip { index: self.selected_idx }) {
                            Ok(_) => self.status = format!("Split clip #{}", self.selected_idx + 1),
                            Err(e) => self.status = e.to_string(),
                        }
                    }
                    if ui.button("Marker (M)").clicked() {
                        let _ = self.state.apply_command(EditorCommand::AddMarker {
                            time: self.play_time,
                            label: format!("M@{:.1}s", self.play_time),
                        });
                        self.status = format!("Added marker at {:.1}s", self.play_time);
                    }
                    ui.separator();
                    ui.label(RichText::new("Zoom:").size(11.0).color(TEXT_MUTED));
                    ui.add(egui::Slider::new(&mut self.timeline_zoom, 0.7..=2.2).show_value(false));
                    ui.separator();
                    ui.label(RichText::new(format!("{:.1}s / {:.1}s", self.play_time, total)).monospace().size(11.0).color(TEXT_MUTED));
                });

                ui.add_space(6.0);

                egui::ScrollArea::horizontal().show(ui, |ui| {
                    let track_w = ((ui.available_width() - 62.0).max(520.0)) * self.timeline_zoom;

                    // Ruler + Markers
                    ui.horizontal(|ui| {
                        ui.allocate_exact_size(Vec2::new(52.0, 18.0), egui::Sense::hover());
                        let (rrect, resp) = ui.allocate_exact_size(Vec2::new(track_w, 18.0), egui::Sense::click_and_drag());
                        ui.painter().rect_filled(rrect, CornerRadius::same(3), Color32::from_rgb(14, 17, 22));
                        let secs = total.ceil() as usize;
                        for s in 0..=secs {
                            let x = rrect.left() + (s as f32 / total as f32) * track_w;
                            ui.painter().line_segment([Pos2::new(x, rrect.top() + 8.0), Pos2::new(x, rrect.bottom())], Stroke::new(1.0_f32, BORDER_COL));
                            if s % 2 == 0 {
                                ui.painter().text(Pos2::new(x + 2.0, rrect.top() + 2.0), egui::Align2::LEFT_TOP, format!("{}s", s), egui::FontId::monospace(9.0), TEXT_MUTED);
                            }
                        }
                        for m in &project.markers {
                            let mx = rrect.left() + (m.time / total) as f32 * track_w;
                            ui.painter().circle_filled(Pos2::new(mx, rrect.center().y), 3.5, Color32::from_rgb(245, 158, 11));
                        }
                        if resp.clicked() || resp.dragged() {
                            if let Some(pos) = resp.interact_pointer_pos() {
                                let frac = ((pos.x - rrect.left()) / track_w).clamp(0.0, 1.0);
                                self.play_time = frac as f64 * total;
                            }
                        }
                    });

                    // V1 Video Track
                    ui.horizontal(|ui| {
                        if ui.selectable_label(self.v1_locked, if self.v1_locked { "V1 🔒" } else { "V1" }).clicked() {
                            self.v1_locked = !self.v1_locked;
                        }
                        ui.spacing_mut().item_spacing.x = 3.0;
                        for (idx, clip) in project.clips.iter().enumerate() {
                            let w = ((clip.duration() / total) as f32 * track_w - 3.0).max(46.0);
                            let active = idx == self.selected_idx;
                            let fill = if active { Color32::from_rgb(28, 59, 130) } else if matches!(clip.kind, ClipKind::Map) { Color32::from_rgb(22, 37, 56) } else { SURFACE_BG };
                            let (rect, resp) = ui.allocate_exact_size(Vec2::new(w, 40.0), egui::Sense::click());
                            ui.painter().rect(rect, CornerRadius::same(5), fill, Stroke::new(1.5_f32, if active { ACCENT_SOFT } else { BORDER_COL }), egui::StrokeKind::Inside);
                            ui.painter().text(rect.left_top() + Vec2::new(6.0, 5.0), egui::Align2::LEFT_TOP, format!("{:02} · {:.1}s", idx + 1, clip.duration()), egui::FontId::monospace(9.5), if active { ACCENT_SOFT } else { TEXT_MUTED });
                            ui.painter().text(rect.left_bottom() + Vec2::new(6.0, -5.0), egui::Align2::LEFT_BOTTOM, clip.subtitle.chars().take(14).collect::<String>(), egui::FontId::proportional(10.5), Color32::WHITE);
                            if resp.clicked() {
                                self.selected_idx = idx;
                                self.play_time = clip.start;
                            }
                        }
                    });

                    // T1 Captions Track
                    ui.horizontal(|ui| {
                        ui.allocate_ui(Vec2::new(52.0, 22.0), |ui| {
                            ui.label(RichText::new("T1").monospace().size(10.5).color(Color32::from_rgb(196, 181, 253)));
                        });
                        ui.spacing_mut().item_spacing.x = 3.0;
                        for clip in &project.clips {
                            let w = ((clip.duration() / total) as f32 * track_w - 3.0).max(46.0);
                            let (rect, _) = ui.allocate_exact_size(Vec2::new(w, 22.0), egui::Sense::hover());
                            ui.painter().rect(rect, CornerRadius::same(4), Color32::from_rgb(46, 36, 70), Stroke::new(1.0_f32, Color32::from_rgb(109, 86, 165)), egui::StrokeKind::Inside);
                            ui.painter().text(rect.left_center() + Vec2::new(6.0, 0.0), egui::Align2::LEFT_CENTER, clip.text.chars().take(18).collect::<String>(), egui::FontId::proportional(9.5), Color32::from_rgb(233, 213, 255));
                        }
                    });

                    // A1 Voice + M1 Score Tracks
                    ui.horizontal(|ui| {
                        ui.allocate_ui(Vec2::new(52.0, 22.0), |ui| {
                            ui.label(RichText::new("A1").monospace().size(10.5).color(Color32::from_rgb(134, 239, 172)));
                        });
                        let (rect, _) = ui.allocate_exact_size(Vec2::new(track_w, 22.0), egui::Sense::hover());
                        ui.painter().rect(rect, CornerRadius::same(4), Color32::from_rgb(18, 38, 28), Stroke::new(1.0_f32, Color32::from_rgb(34, 110, 72)), egui::StrokeKind::Inside);
                        ui.painter().text(rect.left_center() + Vec2::new(8.0, 0.0), egui::Align2::LEFT_CENTER, if self.mixer.vo_muted { "Voice-Over (Muted)" } else { "Voice-Over Track (A1)" }, egui::FontId::monospace(9.5), Color32::from_rgb(134, 239, 172));
                    });
                    ui.horizontal(|ui| {
                        ui.allocate_ui(Vec2::new(52.0, 20.0), |ui| {
                            ui.label(RichText::new("M1").monospace().size(10.5).color(Color32::from_rgb(125, 211, 252)));
                        });
                        let (rect, _) = ui.allocate_exact_size(Vec2::new(track_w, 20.0), egui::Sense::hover());
                        ui.painter().rect(rect, CornerRadius::same(4), Color32::from_rgb(16, 36, 52), Stroke::new(1.0_f32, Color32::from_rgb(35, 105, 148)), egui::StrokeKind::Inside);
                        ui.painter().text(rect.left_center() + Vec2::new(8.0, 0.0), egui::Align2::LEFT_CENTER, if self.mixer.score_muted { "Ambient Score (Muted)" } else { "Ambient Score Bed · Auto-Ducked" }, egui::FontId::monospace(9.5), Color32::from_rgb(125, 211, 252));
                    });
                });
            });

        // Left Media Bin
        egui::SidePanel::left("left_bin")
            .exact_width(250.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::same(10)).stroke(Stroke::new(1.0_f32, BORDER_COL)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.selectable_value(&mut self.left_tab, LeftTab::Clips, "Clips");
                    ui.selectable_value(&mut self.left_tab, LeftTab::Script, "Script");
                });
                ui.separator();

                if self.left_tab == LeftTab::Clips {
                    egui::ScrollArea::vertical().show(ui, |ui| {
                        for (idx, clip) in project.clips.iter().enumerate() {
                            let active = idx == self.selected_idx;
                            if ui
                                .selectable_label(
                                    active,
                                    format!("{:02} · {} ({:.1}s)", idx + 1, clip.subtitle, clip.duration()),
                                )
                                .clicked()
                            {
                                self.selected_idx = idx;
                                self.play_time = clip.start;
                            }
                        }
                    });
                    ui.separator();
                    ui.horizontal(|ui| {
                        if ui.button("Delete").clicked() && !self.v1_locked {
                            match self.state.apply_command(EditorCommand::DeleteClip { index: self.selected_idx }) {
                                Ok(p) => {
                                    self.selected_idx = self.selected_idx.min(p.clips.len().saturating_sub(1));
                                    self.status = "Deleted clip".to_string();
                                }
                                Err(e) => self.status = e.to_string(),
                            }
                        }
                        if ui.button("↑").clicked() && self.selected_idx > 0 && !self.v1_locked {
                            let _ = self.state.apply_command(EditorCommand::MoveClip { from: self.selected_idx, to: self.selected_idx - 1 });
                            self.selected_idx -= 1;
                        }
                        if ui.button("↓").clicked() && self.selected_idx + 1 < project.clips.len() && !self.v1_locked {
                            let _ = self.state.apply_command(EditorCommand::MoveClip { from: self.selected_idx, to: self.selected_idx + 1 });
                            self.selected_idx += 1;
                        }
                    });
                } else {
                    ui.add(egui::TextEdit::multiline(&mut self.script_input).desired_rows(12).desired_width(f32::INFINITY));
                    ui.add_space(6.0);
                    if ui.add(egui::Button::new("Plan Storyboard").fill(ACCENT)).clicked() {
                        let p = self.state.load_from_script("Planned Documentary", "true-crime", &self.script_input);
                        self.selected_idx = 0;
                        self.play_time = 0.0;
                        self.left_tab = LeftTab::Clips;
                        self.status = format!("Planned {} clips ({:.1}s)", p.clips.len(), p.total_duration());
                    }
                }
            });

        // Right Inspector
        egui::SidePanel::right("right_inspector")
            .exact_width(275.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::same(10)).stroke(Stroke::new(1.0_f32, BORDER_COL)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    let resp = ui.add(egui::TextEdit::singleline(&mut self.ai_prompt).hint_text("AI edit prompt...").desired_width(195.0));
                    let enter = resp.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter));
                    if ui.button("Go").clicked() || enter {
                        let p = self.ai_prompt.clone();
                        self.ai_prompt.clear();
                        self.run_ai_text(&p);
                    }
                });
                ui.separator();

                if let Some(clip) = project.clips.get(self.selected_idx).cloned() {
                    ui.label(RichText::new(format!("Inspector · Clip #{:02}", self.selected_idx + 1)).strong());
                    let mut dur = clip.duration();
                    if ui.add(egui::Slider::new(&mut dur, 1.5..=20.0).text("Duration (s)")).changed() {
                        let _ = self.state.apply_command(EditorCommand::SetClipDuration { index: self.selected_idx, duration: dur });
                    }

                    ui.horizontal(|ui| {
                        ui.label("Motion:");
                        for (m, label) in [(Motion::ZoomIn, "Z+"), (Motion::ZoomOut, "Z-"), (Motion::PanLeft, "←"), (Motion::PanRight, "→")] {
                            if ui.selectable_label(clip.motion == m, label).clicked() {
                                let _ = self.state.apply_command(EditorCommand::SetClipMotion { index: self.selected_idx, motion: m });
                            }
                        }
                    });
                    ui.horizontal(|ui| {
                        ui.label("Transition:");
                        if ui.selectable_label(clip.transition == Transition::Cut, "Cut").clicked() {
                            let _ = self.state.apply_command(EditorCommand::SetTransitionAll { transition: Transition::Cut });
                        }
                        if ui.selectable_label(clip.transition == Transition::Fade, "Fade").clicked() {
                            let _ = self.state.apply_command(EditorCommand::SetTransitionAll { transition: Transition::Fade });
                        }
                    });
                    ui.separator();
                    ui.label(RichText::new("Quick Grade").size(11.5).color(TEXT_MUTED));
                    let mut grade = clip.grade.clone();
                    let b = ui.add(egui::Slider::new(&mut grade.brightness, 0.5..=1.5).text("Bright")).changed();
                    let c = ui.add(egui::Slider::new(&mut grade.contrast, 0.6..=1.6).text("Contr")).changed();
                    let s = ui.add(egui::Slider::new(&mut grade.saturation, 0.0..=1.8).text("Sat")).changed();
                    if b || c || s {
                        let _ = self.state.apply_command(EditorCommand::SetClipGrade { index: self.selected_idx, grade });
                    }
                    ui.add_space(6.0);
                    if ui.button("Open Full Color Page →").clicked() {
                        self.page = Page::Color;
                    }
                }
            });

        // Center Program Monitor
        egui::CentralPanel::default()
            .frame(egui::Frame::new().fill(BG_DARK).inner_margin(Margin::same(16)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.label(RichText::new("PROGRAM MONITOR").monospace().size(10.5).color(TEXT_MUTED));
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.checkbox(&mut self.show_guides, "Guides");
                        ui.checkbox(&mut self.vertical_preview, "9:16");
                    });
                });

                ui.vertical_centered(|ui| {
                    if let Some(clip) = project.clips.get(self.selected_idx) {
                        let avail = ui.available_size();
                        let ratio = if self.vertical_preview { 9.0 / 16.0 } else { 16.0 / 9.0 };
                        let target_w = avail.x.min(avail.y * ratio).max(200.0);
                        let target_h = target_w / ratio;
                        let (rect, _) = ui.allocate_exact_size(Vec2::new(target_w, target_h), egui::Sense::hover());

                        let base_bg = match clip.kind {
                            ClipKind::Map => Color32::from_rgb(16, 32, 62),
                            ClipKind::TitleCard => Color32::from_rgb(13, 17, 26),
                            ClipKind::Photo | ClipKind::Video => Color32::from_rgb(20, 25, 36),
                        };

                        ui.painter().rect(rect, CornerRadius::same(10), base_bg, Stroke::new(1.5_f32, BORDER_COL), egui::StrokeKind::Inside);

                        if self.show_guides {
                            let third_x1 = rect.left() + target_w / 3.0;
                            let third_x2 = rect.left() + target_w * 2.0 / 3.0;
                            let third_y1 = rect.top() + target_h / 3.0;
                            let third_y2 = rect.top() + target_h * 2.0 / 3.0;
                            let guide_stroke = Stroke::new(1.0_f32, Color32::from_rgba_unmultiplied(255, 255, 255, 40));
                            ui.painter().line_segment([Pos2::new(third_x1, rect.top()), Pos2::new(third_x1, rect.bottom())], guide_stroke);
                            ui.painter().line_segment([Pos2::new(third_x2, rect.top()), Pos2::new(third_x2, rect.bottom())], guide_stroke);
                            ui.painter().line_segment([Pos2::new(rect.left(), third_y1), Pos2::new(rect.right(), third_y1)], guide_stroke);
                            ui.painter().line_segment([Pos2::new(rect.left(), third_y2), Pos2::new(rect.right(), third_y2)], guide_stroke);
                        }

                        ui.painter().text(rect.center_top() + Vec2::new(0.0, target_h * 0.28), egui::Align2::CENTER_CENTER, &clip.subtitle, egui::FontId::monospace(14.0), ACCENT_SOFT);
                        ui.painter().text(rect.center(), egui::Align2::CENTER_CENTER, &clip.text, egui::FontId::proportional((target_w * 0.036).clamp(14.0, 24.0)), Color32::WHITE);
                        ui.painter().text(rect.left_bottom() + Vec2::new(12.0, -10.0), egui::Align2::LEFT_BOTTOM, format!("{:.1}s–{:.1}s", clip.start, clip.end), egui::FontId::monospace(10.5), TEXT_MUTED);
                    }
                });
            });
    }
}

fn main() -> eframe::Result<()> {
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_inner_size([1360.0, 820.0])
            .with_min_inner_size([960.0, 620.0])
            .with_title("Aether — Kdenlive + DaVinci Resolve Rust Editor"),
        ..Default::default()
    };
    eframe::run_native(
        "Aether",
        options,
        Box::new(|cc| Ok(Box::new(AetherGui::new(cc)))),
    )
}
