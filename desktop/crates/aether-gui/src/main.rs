mod pages;

use aether_app::AppState;
use aether_core::{ClipKind, EditorCommand, Motion, Project, Transition};
use aether_media::probe_media;
use eframe::egui::{self, Color32, CornerRadius, Margin, Pos2, Rect, RichText, Stroke, Vec2};
use pages::color::show_color_page;
use pages::deliver::{show_deliver_page, DeliverState};
use pages::fairlight::{show_fairlight_page, MixerState};
use std::fs;
use std::path::Path;
use std::time::Instant;

// Neutral matte broadcast/NLE palette (DaVinci Resolve / Kdenlive inspired)
const WELL_BG: Color32 = Color32::from_rgb(15, 15, 17);
const PANEL_BG: Color32 = Color32::from_rgb(26, 26, 29);
const CONTROL_BG: Color32 = Color32::from_rgb(36, 36, 40);
const CONTROL_HOVER: Color32 = Color32::from_rgb(48, 48, 54);
const HAIRLINE: Color32 = Color32::from_rgb(46, 46, 52);
const TEXT_PRI: Color32 = Color32::from_rgb(226, 226, 230);
const TEXT_SEC: Color32 = Color32::from_rgb(142, 142, 150);
const PLAYHEAD_COL: Color32 = Color32::from_rgb(235, 92, 52); // Resolve playhead orange-red
const SEL_COL: Color32 = Color32::from_rgb(218, 130, 56);
const V1_FILL: Color32 = Color32::from_rgb(44, 62, 84);
const T1_FILL: Color32 = Color32::from_rgb(74, 58, 92);
const A1_FILL: Color32 = Color32::from_rgb(38, 74, 58);
const M1_FILL: Color32 = Color32::from_rgb(36, 62, 78);

#[derive(PartialEq, Clone, Copy)]
enum Page {
    Edit,
    Color,
    Fairlight,
    Ai,
    Deliver,
}

#[derive(PartialEq, Clone, Copy)]
enum Tool {
    Select,
    Razor,
}

#[derive(PartialEq)]
enum BinTab {
    Media,
    Script,
}

struct AetherGui {
    state: AppState,
    page: Page,
    tool: Tool,
    bin_tab: BinTab,
    selected_idx: usize,
    media_path_input: String,
    imported_media: Vec<(String, f64)>,
    script_input: String,
    ai_prompt: String,
    status: String,
    is_playing: bool,
    play_time: f64,
    timeline_zoom: f32,
    vertical_preview: bool,
    show_guides: bool,
    v1_locked: bool,
    a1_peaks: Vec<f32>,
    last_tick: Instant,
    agent_log: Vec<String>,
    mixer: MixerState,
    deliver: DeliverState,
    trim_drag: Option<(usize, f32, f64)>, // (clip_idx, start_x, start_dur)
}

impl AetherGui {
    fn new(cc: &eframe::CreationContext<'_>) -> Self {
        let mut visuals = egui::Visuals::dark();
        visuals.panel_fill = PANEL_BG;
        visuals.window_fill = PANEL_BG;
        visuals.extreme_bg_color = WELL_BG;
        visuals.faint_bg_color = Color32::from_rgb(21, 21, 24);
        visuals.widgets.noninteractive.bg_fill = CONTROL_BG;
        visuals.widgets.noninteractive.bg_stroke = Stroke::new(1.0_f32, HAIRLINE);
        visuals.widgets.noninteractive.fg_stroke = Stroke::new(1.0_f32, TEXT_PRI);
        visuals.widgets.noninteractive.corner_radius = CornerRadius::same(2);
        visuals.widgets.inactive.bg_fill = CONTROL_BG;
        visuals.widgets.inactive.bg_stroke = Stroke::new(1.0_f32, HAIRLINE);
        visuals.widgets.inactive.fg_stroke = Stroke::new(1.0_f32, TEXT_PRI);
        visuals.widgets.inactive.corner_radius = CornerRadius::same(2);
        visuals.widgets.hovered.bg_fill = CONTROL_HOVER;
        visuals.widgets.hovered.corner_radius = CornerRadius::same(2);
        visuals.widgets.active.bg_fill = Color32::from_rgb(64, 64, 72);
        visuals.widgets.active.corner_radius = CornerRadius::same(2);
        visuals.selection.bg_fill = Color32::from_rgb(56, 86, 128);
        visuals.selection.stroke = Stroke::new(1.0_f32, Color32::from_rgb(130, 170, 225));
        cc.egui_ctx.set_visuals(visuals);

        let mut style = (*cc.egui_ctx.style()).clone();
        style.spacing.item_spacing = Vec2::new(6.0, 5.0);
        style.spacing.button_padding = Vec2::new(7.0, 3.0);
        cc.egui_ctx.set_style(style);

        // Deterministic subtle preview waveform until a real audio file is loaded
        let default_peaks: Vec<f32> = (0..120)
            .map(|i| {
                let x = i as f32 * 0.27;
                ((x.sin().abs() * 0.55) + ((x * 2.3).cos().abs() * 0.35)).clamp(0.08, 0.92)
            })
            .collect();

        let default_script = "In nineteen eleven, the Louvre Museum in Paris was closed for cleaning. \
            For twenty-eight hours, nobody noticed the empty nails. \
            Two years later, a letter arrived in Florence offering to return the painting.";

        Self {
            state: AppState::new(Project::demo()),
            page: Page::Edit,
            tool: Tool::Select,
            bin_tab: BinTab::Media,
            selected_idx: 0,
            media_path_input: String::new(),
            imported_media: Vec::new(),
            script_input: default_script.to_string(),
            ai_prompt: String::new(),
            status: "Ready".to_string(),
            is_playing: false,
            play_time: 0.0,
            timeline_zoom: 1.0,
            vertical_preview: false,
            show_guides: false,
            v1_locked: false,
            a1_peaks: default_peaks,
            last_tick: Instant::now(),
            agent_log: Vec::new(),
            mixer: MixerState::default(),
            deliver: DeliverState::default(),
            trim_drag: None,
        }
    }

    fn run_ai_text(&mut self, raw: &str) {
        let prompt = raw.trim().to_string();
        if prompt.is_empty() {
            return;
        }
        match self.state.apply_ai_prompt(&prompt, self.selected_idx) {
            Ok((proj, count)) => {
                let msg = if count > 0 {
                    format!("[OK] {} ({} ops)", prompt, count)
                } else {
                    format!("[--] No action matched: {}", prompt)
                };
                self.agent_log.push(msg.clone());
                self.status = msg;
                self.selected_idx = self.selected_idx.min(proj.clips.len().saturating_sub(1));
            }
            Err(e) => self.status = format!("Error: {}", e),
        }
    }

    fn import_media_path(&mut self) {
        let path = self.media_path_input.trim().to_string();
        if path.is_empty() {
            return;
        }
        if !Path::new(&path).exists() {
            self.status = format!("File not found: {}", path);
            return;
        }
        match probe_media(&path) {
            Ok(info) => {
                let name = Path::new(&path)
                    .file_name()
                    .and_then(|n| n.to_str())
                    .unwrap_or(&path)
                    .to_string();
                self.imported_media.push((name.clone(), info.duration_sec));
                if let Ok(peaks) = self.state.waveform(Path::new(&path), 120) {
                    if peaks.iter().any(|&v| v > 0.01) {
                        self.a1_peaks = peaks;
                    }
                }
                self.status = format!("Imported {} ({:.1}s)", name, info.duration_sec);
                self.media_path_input.clear();
            }
            Err(e) => self.status = format!("ffprobe failed: {}", e),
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

/// Crisp vector Play/Pause triangle/bars drawn via Painter (zero emojis).
fn paint_play_icon(painter: &egui::Painter, rect: Rect, playing: bool, color: Color32) {
    let c = rect.center();
    if playing {
        painter.rect_filled(Rect::from_center_size(c - Vec2::new(3.5, 0.0), Vec2::new(3.0, 10.0)), CornerRadius::ZERO, color);
        painter.rect_filled(Rect::from_center_size(c + Vec2::new(3.5, 0.0), Vec2::new(3.0, 10.0)), CornerRadius::ZERO, color);
    } else {
        painter.add(egui::Shape::convex_polygon(
            vec![
                Pos2::new(c.x - 4.0, c.y - 5.5),
                Pos2::new(c.x - 4.0, c.y + 5.5),
                Pos2::new(c.x + 5.5, c.y),
            ],
            color,
            Stroke::NONE,
        ));
    }
}

impl eframe::App for AetherGui {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        let now = Instant::now();
        let dt = now.duration_since(self.last_tick).as_secs_f64().min(0.1);
        self.last_tick = now;

        if !ctx.wants_keyboard_input() {
            ctx.input(|i| {
                if i.key_pressed(egui::Key::Space) { self.is_playing = !self.is_playing; }
                if i.key_pressed(egui::Key::V) { self.tool = Tool::Select; }
                if i.key_pressed(egui::Key::C) { self.tool = Tool::Razor; }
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
                    self.status = format!("Marker @ {}", format_smpte(self.play_time));
                }
                if i.key_pressed(egui::Key::S) && !self.v1_locked {
                    if self.state.apply_command(EditorCommand::SplitClip { index: self.selected_idx }).is_ok() {
                        self.status = format!("Split clip {:02}", self.selected_idx + 1);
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
            } else if let Some(idx) = project.clips.iter().position(|c| self.play_time >= c.start && self.play_time < c.end) {
                self.selected_idx = idx;
            }
            ctx.request_repaint();
        } else if self.page == Page::Fairlight {
            ctx.request_repaint();
        }

        // Slim Broadcast Menu Strip
        egui::TopBottomPanel::top("menu_bar")
            .exact_height(32.0)
            .frame(egui::Frame::new().fill(Color32::from_rgb(20, 20, 23)).inner_margin(Margin::symmetric(10, 4)).stroke(Stroke::new(1.0_f32, HAIRLINE)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.label(RichText::new("AETHER").strong().size(11.5).color(TEXT_PRI));
                    ui.label(RichText::new("/").color(TEXT_SEC));
                    ui.label(RichText::new(&project.title).size(11.5).color(TEXT_SEC));
                    ui.separator();
                    if ui.small_button("Undo").clicked() {
                        let (p, ok) = self.state.undo();
                        if ok {
                            self.selected_idx = self.selected_idx.min(p.clips.len().saturating_sub(1));
                            self.status = "Undo".to_string();
                        }
                    }
                    if ui.small_button("Redo").clicked() {
                        if self.state.redo().1 {
                            self.status = "Redo".to_string();
                        }
                    }
                    if ui.small_button("Save").clicked() {
                        if let Ok(json) = serde_json::to_string_pretty(&project) {
                            let _ = fs::write("/tmp/aether_project.json", json);
                            self.status = "Saved /tmp/aether_project.json".to_string();
                        }
                    }

                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.label(RichText::new(format!("{}x{} @ {}fps", project.width, project.height, project.fps)).monospace().size(10.5).color(TEXT_SEC));
                        ui.separator();
                        ui.label(RichText::new(&self.status).size(10.5).color(TEXT_SEC));
                    });
                });
            });

        // Bottom DaVinci Resolve Workspace Page Switcher
        egui::TopBottomPanel::bottom("page_bar")
            .exact_height(30.0)
            .frame(egui::Frame::new().fill(Color32::from_rgb(18, 18, 20)).inner_margin(Margin::symmetric(8, 3)).stroke(Stroke::new(1.0_f32, HAIRLINE)))
            .show(ctx, |ui| {
                ui.horizontal_centered(|ui| {
                    ui.spacing_mut().item_spacing.x = 2.0;
                    for (page, label) in [
                        (Page::Edit, "Edit"),
                        (Page::Color, "Color"),
                        (Page::Fairlight, "Fairlight"),
                        (Page::Ai, "AI"),
                        (Page::Deliver, "Deliver"),
                    ] {
                        let active = self.page == page;
                        let resp = ui.add(
                            egui::Button::new(
                                RichText::new(label)
                                    .size(11.5)
                                    .color(if active { TEXT_PRI } else { TEXT_SEC }),
                            )
                            .fill(if active { Color32::from_rgb(38, 38, 44) } else { Color32::TRANSPARENT })
                            .stroke(if active { Stroke::new(1.0_f32, Color32::from_rgb(78, 78, 88)) } else { Stroke::NONE })
                            .min_size(Vec2::new(72.0, 22.0)),
                        );
                        if active {
                            let r = resp.rect;
                            ui.painter().line_segment(
                                [Pos2::new(r.left() + 8.0, r.bottom()), Pos2::new(r.right() - 8.0, r.bottom())],
                                Stroke::new(2.0_f32, PLAYHEAD_COL),
                            );
                        }
                        if resp.clicked() {
                            self.page = page;
                        }
                    }
                });
            });

        match self.page {
            Page::Color => {
                egui::CentralPanel::default()
                    .frame(egui::Frame::new().fill(WELL_BG).inner_margin(Margin::same(18)))
                    .show(ctx, |ui| {
                        egui::ScrollArea::vertical().show(ui, |ui| {
                            show_color_page(ui, &self.state, self.selected_idx, &mut self.status);
                        });
                    });
            }
            Page::Fairlight => {
                egui::CentralPanel::default()
                    .frame(egui::Frame::new().fill(WELL_BG).inner_margin(Margin::same(18)))
                    .show(ctx, |ui| {
                        show_fairlight_page(ui, &self.state, &mut self.mixer, self.is_playing, &mut self.status);
                    });
            }
            Page::Ai => {
                egui::CentralPanel::default()
                    .frame(egui::Frame::new().fill(WELL_BG).inner_margin(Margin::same(18)))
                    .show(ctx, |ui| {
                        ui.label(RichText::new("AI Command Console").size(15.0).strong());
                        ui.label(RichText::new("Natural-language timeline edits mapped to typed EditorCommand actions with full Undo.").size(11.5).color(TEXT_SEC));
                        ui.add_space(10.0);
                        ui.horizontal_wrapped(|ui| {
                            for chip in ["set all shots to 3s", "fade all clips", "split shot 1", "black and white", "zoom out", "add marker"] {
                                if ui.button(chip).clicked() {
                                    self.run_ai_text(chip);
                                }
                            }
                        });
                        ui.add_space(8.0);
                        ui.horizontal(|ui| {
                            let resp = ui.add(egui::TextEdit::singleline(&mut self.ai_prompt).hint_text("Enter edit command...").desired_width(420.0));
                            let enter = resp.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter));
                            if ui.button("Execute").clicked() || enter {
                                let p = self.ai_prompt.clone();
                                self.ai_prompt.clear();
                                self.run_ai_text(&p);
                            }
                        });
                        ui.add_space(12.0);
                        ui.separator();
                        egui::ScrollArea::vertical().show(ui, |ui| {
                            for line in self.agent_log.iter().rev() {
                                ui.label(RichText::new(line).monospace().size(11.0).color(TEXT_SEC));
                            }
                        });
                    });
            }
            Page::Deliver => {
                egui::CentralPanel::default()
                    .frame(egui::Frame::new().fill(WELL_BG).inner_margin(Margin::same(18)))
                    .show(ctx, |ui| {
                        show_deliver_page(ui, &self.state, &mut self.deliver, &mut self.status);
                    });
            }
            Page::Edit => self.show_edit_page(ctx, &project, total),
        }
    }
}

impl AetherGui {
    fn show_edit_page(&mut self, ctx: &egui::Context, project: &Project, total: f64) {
        // Resizable Multi-Track Timeline Dock
        egui::TopBottomPanel::bottom("timeline_dock")
            .resizable(true)
            .default_height(210.0)
            .min_height(155.0)
            .max_height(340.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::symmetric(8, 6)).stroke(Stroke::new(1.0_f32, HAIRLINE)))
            .show(ctx, |ui| {
                // Timeline Tool Strip (no emojis, crisp text/keybind hints)
                ui.horizontal(|ui| {
                    if ui.selectable_label(self.tool == Tool::Select, "Select (V)").clicked() {
                        self.tool = Tool::Select;
                    }
                    if ui.selectable_label(self.tool == Tool::Razor, "Razor (C)").clicked() {
                        self.tool = Tool::Razor;
                    }
                    ui.separator();
                    if ui.small_button("Split (S)").clicked() && !self.v1_locked {
                        match self.state.apply_command(EditorCommand::SplitClip { index: self.selected_idx }) {
                            Ok(_) => self.status = format!("Split clip {:02}", self.selected_idx + 1),
                            Err(e) => self.status = e.to_string(),
                        }
                    }
                    if ui.small_button("Marker (M)").clicked() {
                        let _ = self.state.apply_command(EditorCommand::AddMarker {
                            time: self.play_time,
                            label: format!("M@{:.1}s", self.play_time),
                        });
                        self.status = format!("Marker @ {}", format_smpte(self.play_time));
                    }
                    if ui.small_button("Delete").clicked() && !self.v1_locked {
                        if let Ok(p) = self.state.apply_command(EditorCommand::DeleteClip { index: self.selected_idx }) {
                            self.selected_idx = self.selected_idx.min(p.clips.len().saturating_sub(1));
                        }
                    }
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.add(egui::Slider::new(&mut self.timeline_zoom, 0.7..=3.0).show_value(false));
                        ui.label(RichText::new("Zoom").size(10.5).color(TEXT_SEC));
                    });
                });

                ui.add_space(4.0);

                // Track Headers (left) + Scrollable Tracks + Continuous Playhead
                let header_w = 56.0_f32;
                let row_ruler_h = 20.0_f32;
                let row_v1_h = 46.0_f32;
                let row_t1_h = 24.0_f32;
                let row_a1_h = 34.0_f32;
                let row_m1_h = 22.0_f32;
                let gap = 3.0_f32;
                let total_h = row_ruler_h + row_v1_h + row_t1_h + row_a1_h + row_m1_h + gap * 4.0;

                ui.horizontal_top(|ui| {
                    // Fixed Left Track Header Column
                    ui.vertical(|ui| {
                        ui.set_width(header_w);
                        ui.allocate_exact_size(Vec2::new(header_w, row_ruler_h), egui::Sense::hover());
                        ui.add_space(gap);

                        let (vr, vresp) = ui.allocate_exact_size(Vec2::new(header_w, row_v1_h), egui::Sense::click());
                        ui.painter().rect(vr, CornerRadius::same(2), if self.v1_locked { Color32::from_rgb(56, 38, 34) } else { CONTROL_BG }, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);
                        ui.painter().text(vr.center(), egui::Align2::CENTER_CENTER, if self.v1_locked { "V1 [L]" } else { "V1" }, egui::FontId::monospace(10.5), TEXT_PRI);
                        if vresp.clicked() { self.v1_locked = !self.v1_locked; }
                        ui.add_space(gap);

                        let (tr, _) = ui.allocate_exact_size(Vec2::new(header_w, row_t1_h), egui::Sense::hover());
                        ui.painter().rect(tr, CornerRadius::same(2), CONTROL_BG, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);
                        ui.painter().text(tr.center(), egui::Align2::CENTER_CENTER, "T1", egui::FontId::monospace(10.0), Color32::from_rgb(198, 180, 224));
                        ui.add_space(gap);

                        let (ar, aresp) = ui.allocate_exact_size(Vec2::new(header_w, row_a1_h), egui::Sense::click());
                        ui.painter().rect(ar, CornerRadius::same(2), if self.mixer.vo_muted { Color32::from_rgb(54, 34, 34) } else { CONTROL_BG }, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);
                        ui.painter().text(ar.center(), egui::Align2::CENTER_CENTER, if self.mixer.vo_muted { "A1 [M]" } else { "A1" }, egui::FontId::monospace(10.0), Color32::from_rgb(122, 204, 160));
                        if aresp.clicked() { self.mixer.vo_muted = !self.mixer.vo_muted; }
                        ui.add_space(gap);

                        let (mr, mresp) = ui.allocate_exact_size(Vec2::new(header_w, row_m1_h), egui::Sense::click());
                        ui.painter().rect(mr, CornerRadius::same(2), if self.mixer.score_muted { Color32::from_rgb(54, 34, 34) } else { CONTROL_BG }, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);
                        ui.painter().text(mr.center(), egui::Align2::CENTER_CENTER, if self.mixer.score_muted { "M1 [M]" } else { "M1" }, egui::FontId::monospace(10.0), Color32::from_rgb(126, 188, 222));
                        if mresp.clicked() { self.mixer.score_muted = !self.mixer.score_muted; }
                    });

                    // Scrollable Multi-Track Canvas
                    egui::ScrollArea::horizontal().show(ui, |ui| {
                        let track_w = ui.available_width().max(640.0) * self.timeline_zoom;
                        let (canvas, c_resp) = ui.allocate_exact_size(Vec2::new(track_w, total_h), egui::Sense::click_and_drag());
                        let p = ui.painter();

                        // Recessed track bed
                        p.rect_filled(canvas, CornerRadius::same(2), WELL_BG);

                        let y_ruler = canvas.top();
                        let y_v1 = y_ruler + row_ruler_h + gap;
                        let y_t1 = y_v1 + row_v1_h + gap;
                        let y_a1 = y_t1 + row_t1_h + gap;
                        let y_m1 = y_a1 + row_a1_h + gap;

                        // Ruler + ticks + markers
                        let ruler_rect = Rect::from_min_size(Pos2::new(canvas.left(), y_ruler), Vec2::new(track_w, row_ruler_h));
                        p.rect_filled(ruler_rect, CornerRadius::ZERO, Color32::from_rgb(22, 22, 25));
                        let secs = total.ceil() as usize;
                        for s in 0..=secs {
                            let x = canvas.left() + (s as f32 / total as f32) * track_w;
                            let major = s % 2 == 0;
                            p.line_segment(
                                [Pos2::new(x, ruler_rect.bottom() - if major { 10.0 } else { 5.0 }), Pos2::new(x, ruler_rect.bottom())],
                                Stroke::new(1.0_f32, Color32::from_rgb(72, 72, 80)),
                            );
                            if major {
                                p.text(Pos2::new(x + 3.0, ruler_rect.top() + 2.0), egui::Align2::LEFT_TOP, format!("00:{:02}", s), egui::FontId::monospace(9.5), TEXT_SEC);
                            }
                        }
                        for m in &project.markers {
                            let mx = canvas.left() + (m.time / total) as f32 * track_w;
                            p.add(egui::Shape::convex_polygon(
                                vec![Pos2::new(mx - 4.0, y_ruler + 2.0), Pos2::new(mx + 4.0, y_ruler + 2.0), Pos2::new(mx, y_ruler + 9.0)],
                                Color32::from_rgb(235, 178, 52),
                                Stroke::NONE,
                            ));
                        }

                        // Scrub when dragging/clicking ruler
                        if (c_resp.clicked() || c_resp.dragged()) && self.trim_drag.is_none() {
                            if let Some(pos) = c_resp.interact_pointer_pos() {
                                if pos.y <= y_ruler + row_ruler_h {
                                    let frac = ((pos.x - canvas.left()) / track_w).clamp(0.0, 1.0);
                                    self.play_time = frac as f64 * total;
                                }
                            }
                        }

                        // V1 Clips + Trim Handles
                        let mut clicked_clip = None;
                        for (idx, clip) in project.clips.iter().enumerate() {
                            let x0 = canvas.left() + (clip.start / total) as f32 * track_w;
                            let w = ((clip.duration() / total) as f32 * track_w - 2.0).max(20.0);
                            let rect = Rect::from_min_size(Pos2::new(x0, y_v1), Vec2::new(w, row_v1_h));
                            let active = idx == self.selected_idx;

                            p.rect(
                                rect,
                                CornerRadius::same(2),
                                if active { Color32::from_rgb(54, 78, 108) } else { V1_FILL },
                                Stroke::new(if active { 1.5_f32 } else { 1.0_f32 }, if active { SEL_COL } else { Color32::from_rgb(66, 88, 114) }),
                                egui::StrokeKind::Inside,
                            );
                            // Subtle film top header band
                            p.rect_filled(Rect::from_min_size(rect.left_top(), Vec2::new(w, 15.0)), CornerRadius::ZERO, Color32::from_black_alpha(65));
                            p.text(rect.left_top() + Vec2::new(5.0, 2.0), egui::Align2::LEFT_TOP, format!("{:02} {}", idx + 1, clip.subtitle.chars().take(12).collect::<String>()), egui::FontId::monospace(9.0), TEXT_PRI);
                            p.text(rect.left_bottom() + Vec2::new(5.0, -4.0), egui::Align2::LEFT_BOTTOM, format!("{:.1}s", clip.duration()), egui::FontId::monospace(9.0), Color32::from_rgb(198, 210, 224));

                            if c_resp.clicked() {
                                if let Some(pos) = c_resp.interact_pointer_pos() {
                                    if rect.contains(pos) {
                                        clicked_clip = Some((idx, clip.start));
                                    }
                                }
                            }
                        }

                        if let Some((idx, start)) = clicked_clip {
                            if self.tool == Tool::Razor && !self.v1_locked {
                                if self.state.apply_command(EditorCommand::SplitClip { index: idx }).is_ok() {
                                    self.status = format!("Razor split clip {:02}", idx + 1);
                                }
                            } else {
                                self.selected_idx = idx;
                                self.play_time = start;
                            }
                        }

                        // T1 Captions Track
                        for clip in &project.clips {
                            let x0 = canvas.left() + (clip.start / total) as f32 * track_w;
                            let w = ((clip.duration() / total) as f32 * track_w - 2.0).max(20.0);
                            let rect = Rect::from_min_size(Pos2::new(x0, y_t1), Vec2::new(w, row_t1_h));
                            p.rect(rect, CornerRadius::same(2), T1_FILL, Stroke::new(1.0_f32, Color32::from_rgb(104, 84, 128)), egui::StrokeKind::Inside);
                            p.text(rect.left_center() + Vec2::new(5.0, 0.0), egui::Align2::LEFT_CENTER, clip.text.chars().take(22).collect::<String>(), egui::FontId::proportional(9.5), Color32::from_rgb(225, 214, 240));
                        }

                        // A1 Voice-Over Waveform Track (real vector bars)
                        let a1_rect = Rect::from_min_size(Pos2::new(canvas.left(), y_a1), Vec2::new(track_w, row_a1_h));
                        p.rect(a1_rect, CornerRadius::same(2), A1_FILL, Stroke::new(1.0_f32, Color32::from_rgb(56, 108, 84)), egui::StrokeKind::Inside);
                        if !self.a1_peaks.is_empty() {
                            let n = self.a1_peaks.len();
                            let bar_step = track_w / n as f32;
                            let mid_y = a1_rect.center().y;
                            let wave_col = if self.mixer.vo_muted { Color32::from_rgba_unmultiplied(120, 130, 126, 80) } else { Color32::from_rgb(102, 212, 152) };
                            for (i, &peak) in self.a1_peaks.iter().enumerate() {
                                let bx = a1_rect.left() + i as f32 * bar_step + bar_step * 0.5;
                                let bh = (peak * (row_a1_h - 8.0)).max(2.0) * 0.5;
                                p.line_segment([Pos2::new(bx, mid_y - bh), Pos2::new(bx, mid_y + bh)], Stroke::new((bar_step * 0.45).max(1.0), wave_col));
                            }
                        }

                        // M1 Score Track
                        let m1_rect = Rect::from_min_size(Pos2::new(canvas.left(), y_m1), Vec2::new(track_w, row_m1_h));
                        p.rect(m1_rect, CornerRadius::same(2), M1_FILL, Stroke::new(1.0_f32, Color32::from_rgb(54, 92, 114)), egui::StrokeKind::Inside);
                        p.text(m1_rect.left_center() + Vec2::new(6.0, 0.0), egui::Align2::LEFT_CENTER, if self.mixer.score_muted { "Ambient Score (Muted)" } else { "Ambient Score · Auto-Ducked" }, egui::FontId::monospace(9.5), Color32::from_rgb(168, 214, 240));

                        // Continuous Vertical Playhead Needle across ALL tracks
                        let ph_x = canvas.left() + (self.play_time / total).clamp(0.0, 1.0) as f32 * track_w;
                        p.line_segment([Pos2::new(ph_x, y_ruler), Pos2::new(ph_x, canvas.bottom())], Stroke::new(1.5_f32, PLAYHEAD_COL));
                        p.add(egui::Shape::convex_polygon(
                            vec![Pos2::new(ph_x - 5.0, y_ruler), Pos2::new(ph_x + 5.0, y_ruler), Pos2::new(ph_x, y_ruler + 8.0)],
                            PLAYHEAD_COL,
                            Stroke::NONE,
                        ));
                    });
                });
            });

        // Resizable Left Media Pool / Script Bin
        egui::SidePanel::left("media_pool")
            .resizable(true)
            .default_width(248.0)
            .min_width(190.0)
            .max_width(360.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::same(8)).stroke(Stroke::new(1.0_f32, HAIRLINE)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.selectable_value(&mut self.bin_tab, BinTab::Media, "Media Pool");
                    ui.selectable_value(&mut self.bin_tab, BinTab::Script, "Script");
                });
                ui.separator();

                if self.bin_tab == BinTab::Media {
                    ui.horizontal(|ui| {
                        ui.add(egui::TextEdit::singleline(&mut self.media_path_input).hint_text("/path/to/media.mp4").desired_width(160.0));
                        if ui.small_button("Add").clicked() {
                            self.import_media_path();
                        }
                    });
                    if !self.imported_media.is_empty() {
                        ui.add_space(4.0);
                        for (name, dur) in &self.imported_media {
                            ui.label(RichText::new(format!("• {} ({:.1}s)", name, dur)).monospace().size(10.0).color(TEXT_SEC));
                        }
                    }
                    ui.separator();
                    ui.label(RichText::new("Timeline Clips").size(10.5).color(TEXT_SEC));
                    egui::ScrollArea::vertical().show(ui, |ui| {
                        for (idx, clip) in project.clips.iter().enumerate() {
                            let active = idx == self.selected_idx;
                            if ui.selectable_label(active, format!("{:02}  {}   {:.1}s", idx + 1, clip.subtitle, clip.duration())).clicked() {
                                self.selected_idx = idx;
                                self.play_time = clip.start;
                            }
                        }
                    });
                } else {
                    ui.add(egui::TextEdit::multiline(&mut self.script_input).desired_rows(12).desired_width(f32::INFINITY));
                    ui.add_space(6.0);
                    if ui.button("Plan Storyboard").clicked() {
                        let p = self.state.load_from_script("Documentary", "true-crime", &self.script_input);
                        self.selected_idx = 0;
                        self.play_time = 0.0;
                        self.bin_tab = BinTab::Media;
                        self.status = format!("Planned {} clips ({:.1}s)", p.clips.len(), p.total_duration());
                    }
                }
            });

        // Resizable Right Inspector
        egui::SidePanel::right("inspector_panel")
            .resizable(true)
            .default_width(264.0)
            .min_width(210.0)
            .max_width(360.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::same(8)).stroke(Stroke::new(1.0_f32, HAIRLINE)))
            .show(ctx, |ui| {
                ui.label(RichText::new("AI Quick Edit").size(10.5).color(TEXT_SEC));
                ui.horizontal(|ui| {
                    let resp = ui.add(egui::TextEdit::singleline(&mut self.ai_prompt).hint_text("split shot 1, fade all...").desired_width(190.0));
                    let enter = resp.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter));
                    if ui.small_button("Run").clicked() || enter {
                        let p = self.ai_prompt.clone();
                        self.ai_prompt.clear();
                        self.run_ai_text(&p);
                    }
                });
                ui.separator();

                if let Some(clip) = project.clips.get(self.selected_idx).cloned() {
                    ui.label(RichText::new(format!("Inspector — Clip {:02}", self.selected_idx + 1)).strong().size(11.5));
                    ui.add_space(4.0);
                    let mut dur = clip.duration();
                    if ui.add(egui::Slider::new(&mut dur, 1.5..=20.0).text("Duration (s)")).changed() {
                        let _ = self.state.apply_command(EditorCommand::SetClipDuration { index: self.selected_idx, duration: dur });
                    }
                    ui.horizontal(|ui| {
                        ui.label(RichText::new("Motion").size(11.0).color(TEXT_SEC));
                        for (m, lbl) in [(Motion::ZoomIn, "In"), (Motion::ZoomOut, "Out"), (Motion::PanLeft, "L"), (Motion::PanRight, "R")] {
                            if ui.selectable_label(clip.motion == m, lbl).clicked() {
                                let _ = self.state.apply_command(EditorCommand::SetClipMotion { index: self.selected_idx, motion: m });
                            }
                        }
                    });
                    ui.horizontal(|ui| {
                        ui.label(RichText::new("Trans.").size(11.0).color(TEXT_SEC));
                        if ui.selectable_label(clip.transition == Transition::Cut, "Cut").clicked() {
                            let _ = self.state.apply_command(EditorCommand::SetTransitionAll { transition: Transition::Cut });
                        }
                        if ui.selectable_label(clip.transition == Transition::Fade, "Fade").clicked() {
                            let _ = self.state.apply_command(EditorCommand::SetTransitionAll { transition: Transition::Fade });
                        }
                    });
                    ui.separator();
                    ui.label(RichText::new("Color Grade").size(10.5).color(TEXT_SEC));
                    let mut grade = clip.grade.clone();
                    let b = ui.add(egui::Slider::new(&mut grade.brightness, 0.5..=1.5).text("Lift")).changed();
                    let c = ui.add(egui::Slider::new(&mut grade.contrast, 0.6..=1.6).text("Gamma")).changed();
                    let s = ui.add(egui::Slider::new(&mut grade.saturation, 0.0..=1.8).text("Gain")).changed();
                    if b || c || s {
                        let _ = self.state.apply_command(EditorCommand::SetClipGrade { index: self.selected_idx, grade });
                    }
                    ui.add_space(6.0);
                    ui.horizontal(|ui| {
                        if ui.small_button("Up").clicked() && self.selected_idx > 0 && !self.v1_locked {
                            let _ = self.state.apply_command(EditorCommand::MoveClip { from: self.selected_idx, to: self.selected_idx - 1 });
                            self.selected_idx -= 1;
                        }
                        if ui.small_button("Down").clicked() && self.selected_idx + 1 < project.clips.len() && !self.v1_locked {
                            let _ = self.state.apply_command(EditorCommand::MoveClip { from: self.selected_idx, to: self.selected_idx + 1 });
                            self.selected_idx += 1;
                        }
                        if ui.small_button("Color Page").clicked() {
                            self.page = Page::Color;
                        }
                    });
                }
            });

        // Center Program Monitor
        egui::CentralPanel::default()
            .frame(egui::Frame::new().fill(WELL_BG).inner_margin(Margin::same(12)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.label(RichText::new("Timeline 1").size(11.0).color(TEXT_SEC));
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.checkbox(&mut self.show_guides, "Guides");
                        ui.checkbox(&mut self.vertical_preview, "9:16");
                    });
                });

                // Preview Canvas
                let avail_h = (ui.available_height() - 36.0).max(120.0);
                let avail_w = ui.available_width().max(180.0);
                let ratio = if self.vertical_preview { 9.0 / 16.0 } else { 16.0 / 9.0 };
                let target_w = avail_w.min(avail_h * ratio);
                let target_h = target_w / ratio;

                ui.vertical_centered(|ui| {
                    if let Some(clip) = project.clips.get(self.selected_idx) {
                        let (rect, _) = ui.allocate_exact_size(Vec2::new(target_w, target_h), egui::Sense::hover());
                        let p = ui.painter();

                        // Preview shade reflects live Brightness/Contrast grade
                        let br = clip.grade.brightness.clamp(0.5, 1.5);
                        let sat = clip.grade.saturation.clamp(0.0, 1.8);
                        let (base_r, base_g, base_b) = match clip.kind {
                            ClipKind::Map => (18.0, 32.0 + 18.0 * sat.min(1.0), 58.0 + 28.0 * sat.min(1.0)),
                            ClipKind::TitleCard => (16.0, 16.0, 20.0),
                            ClipKind::Photo | ClipKind::Video => (24.0, 26.0, 30.0 + 12.0 * sat.min(1.0)),
                        };
                        let bg = Color32::from_rgb(
                            (base_r * br).clamp(6.0, 95.0) as u8,
                            (base_g * br).clamp(6.0, 115.0) as u8,
                            (base_b * br).clamp(6.0, 135.0) as u8,
                        );

                        p.rect(rect, CornerRadius::ZERO, bg, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);

                        if self.show_guides {
                            let gs = Stroke::new(1.0_f32, Color32::from_rgba_unmultiplied(255, 255, 255, 38));
                            for f in [1.0 / 3.0, 2.0 / 3.0] {
                                p.line_segment([Pos2::new(rect.left() + target_w * f, rect.top()), Pos2::new(rect.left() + target_w * f, rect.bottom())], gs);
                                p.line_segment([Pos2::new(rect.left(), rect.top() + target_h * f), Pos2::new(rect.right(), rect.top() + target_h * f)], gs);
                            }
                            let safe = rect.shrink2(Vec2::new(target_w * 0.08, target_h * 0.08));
                            p.rect_stroke(safe, CornerRadius::ZERO, Stroke::new(1.0_f32, Color32::from_rgba_unmultiplied(235, 178, 52, 55)), egui::StrokeKind::Inside);
                        }

                        p.text(rect.center_top() + Vec2::new(0.0, target_h * 0.30), egui::Align2::CENTER_CENTER, &clip.subtitle, egui::FontId::monospace(13.0), SEL_COL);
                        p.text(rect.center(), egui::Align2::CENTER_CENTER, &clip.text, egui::FontId::proportional((target_w * 0.036).clamp(13.0, 22.0)), TEXT_PRI);
                        p.text(rect.left_bottom() + Vec2::new(10.0, -8.0), egui::Align2::LEFT_BOTTOM, format!("{:.1}s - {:.1}s", clip.start, clip.end), egui::FontId::monospace(10.0), TEXT_SEC);
                    }
                });

                // Precision Vector Transport Strip
                ui.add_space(6.0);
                ui.horizontal(|ui| {
                    ui.label(RichText::new(format_smpte(self.play_time)).monospace().size(12.0).color(TEXT_PRI));
                    ui.with_layout(egui::Layout::centered_and_justified(egui::Direction::LeftToRight), |ui| {
                        ui.horizontal(|ui| {
                            if ui.small_button("|<").clicked() { self.play_time = 0.0; }
                            let (prect, presp) = ui.allocate_exact_size(Vec2::new(28.0, 22.0), egui::Sense::click());
                            ui.painter().rect(prect, CornerRadius::same(2), if self.is_playing { PLAYHEAD_COL } else { CONTROL_BG }, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);
                            paint_play_icon(ui.painter(), prect, self.is_playing, TEXT_PRI);
                            if presp.clicked() { self.is_playing = !self.is_playing; }
                            if ui.small_button(">|").clicked() { self.play_time = total; }
                        });
                    });
                    ui.label(RichText::new(format_smpte(total)).monospace().size(11.0).color(TEXT_SEC));
                });
            });
    }
}

fn main() -> eframe::Result<()> {
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_inner_size([1380.0, 840.0])
            .with_min_inner_size([960.0, 620.0])
            .with_title("Aether"),
        ..Default::default()
    };
    eframe::run_native(
        "Aether",
        options,
        Box::new(|cc| Ok(Box::new(AetherGui::new(cc)))),
    )
}
