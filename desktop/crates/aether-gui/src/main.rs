mod icons;
mod pages;

use aether_app::AppState;
use aether_core::{ClipKind, EditorCommand, Motion, Project, Transition};
use aether_media::probe_media;
use eframe::egui::{self, Color32, CornerRadius, Margin, Pos2, Rect, RichText, Sense, Stroke, Vec2};
use icons::{icon_button, paint_icon, Icon};
use pages::color::show_color_page;
use pages::deliver::{show_deliver_page, DeliverState};
use pages::fairlight::{show_fairlight_page, MixerState};
use std::fs;
use std::path::Path;
use std::time::Instant;

// Exact matte DaVinci Resolve broadcast palette
const WELL_BG: Color32 = Color32::from_rgb(15, 15, 17);
const PANEL_BG: Color32 = Color32::from_rgb(26, 26, 29);
const CONTROL_BG: Color32 = Color32::from_rgb(34, 34, 38);
const CONTROL_HOVER: Color32 = Color32::from_rgb(46, 46, 52);
const HAIRLINE: Color32 = Color32::from_rgb(44, 44, 50);
const TEXT_PRI: Color32 = Color32::from_rgb(228, 228, 232);
const TEXT_SEC: Color32 = Color32::from_rgb(142, 142, 150);
const PLAYHEAD_COL: Color32 = Color32::from_rgb(235, 92, 52);
const SEL_COL: Color32 = Color32::from_rgb(218, 130, 56);
const SNAP_COL: Color32 = Color32::from_rgb(235, 188, 62);
const V1_FILL: Color32 = Color32::from_rgb(42, 62, 86);
const T1_FILL: Color32 = Color32::from_rgb(72, 56, 92);
const A1_FILL: Color32 = Color32::from_rgb(36, 72, 56);
const M1_FILL: Color32 = Color32::from_rgb(34, 60, 76);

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
    shuttle_rate: f64, // -2.0, -1.0, 0.0, 1.0, 2.0 (J/K/L)
    loop_playback: bool,
    play_time: f64,
    mark_in: Option<f64>,
    mark_out: Option<f64>,
    snap_enabled: bool,
    snap_line_time: Option<f64>,
    timeline_zoom: f32,
    vertical_preview: bool,
    show_guides: bool,
    v1_locked: bool,
    v1_visible: bool,
    t1_visible: bool,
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
        visuals.faint_bg_color = Color32::from_rgb(20, 20, 23);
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
        visuals.widgets.active.bg_fill = Color32::from_rgb(62, 62, 70);
        visuals.widgets.active.corner_radius = CornerRadius::same(2);
        visuals.selection.bg_fill = Color32::from_rgb(56, 86, 128);
        visuals.selection.stroke = Stroke::new(1.0_f32, Color32::from_rgb(130, 170, 225));
        cc.egui_ctx.set_visuals(visuals);

        let mut style = (*cc.egui_ctx.style()).clone();
        style.spacing.item_spacing = Vec2::new(5.0, 4.0);
        style.spacing.button_padding = Vec2::new(6.0, 3.0);
        cc.egui_ctx.set_style(style);

        let default_peaks: Vec<f32> = (0..140)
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
            shuttle_rate: 1.0,
            loop_playback: false,
            play_time: 0.0,
            mark_in: None,
            mark_out: None,
            snap_enabled: true,
            snap_line_time: None,
            timeline_zoom: 1.0,
            vertical_preview: false,
            show_guides: false,
            v1_locked: false,
            v1_visible: true,
            t1_visible: true,
            a1_peaks: default_peaks,
            last_tick: Instant::now(),
            agent_log: Vec::new(),
            mixer: MixerState::default(),
            deliver: DeliverState::default(),
            trim_drag: None,
        }
    }

    fn snap_time(&self, project: &Project, raw: f64, threshold_sec: f64) -> (f64, Option<f64>) {
        if !self.snap_enabled {
            return (raw, None);
        }
        let mut best_t = raw;
        let mut best_d = threshold_sec;
        let mut snapped = None;
        for c in &project.clips {
            for edge in [c.start, c.end] {
                let d = (raw - edge).abs();
                if d < best_d {
                    best_d = d;
                    best_t = edge;
                    snapped = Some(edge);
                }
            }
        }
        for m in &project.markers {
            let d = (raw - m.time).abs();
            if d < best_d {
                best_d = d;
                best_t = m.time;
                snapped = Some(m.time);
            }
        }
        for mark in [self.mark_in, self.mark_out].into_iter().flatten() {
            let d = (raw - mark).abs();
            if d < best_d {
                best_d = d;
                best_t = mark;
                snapped = Some(mark);
            }
        }
        (best_t, snapped)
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
                if let Ok(peaks) = self.state.waveform(Path::new(&path), 140) {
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

    fn handle_shortcuts(&mut self, ctx: &egui::Context, total: f64, fps: f64) {
        if ctx.wants_keyboard_input() {
            return;
        }
        let frame_step = 1.0 / fps.max(1.0);
        ctx.input(|i| {
            let cmd = i.modifiers.ctrl || i.modifiers.command;
            if cmd && i.modifiers.shift && i.key_pressed(egui::Key::Z) {
                if self.state.redo().1 {
                    self.status = "Redo".to_string();
                }
            } else if cmd && i.key_pressed(egui::Key::Z) {
                let (p, ok) = self.state.undo();
                if ok {
                    self.selected_idx = self.selected_idx.min(p.clips.len().saturating_sub(1));
                    self.status = "Undo".to_string();
                }
            }
            if i.key_pressed(egui::Key::Space) {
                self.is_playing = !self.is_playing;
                self.shuttle_rate = 1.0;
            }
            if i.key_pressed(egui::Key::J) {
                self.is_playing = true;
                self.shuttle_rate = if self.shuttle_rate < 0.0 { (self.shuttle_rate * 2.0).max(-4.0) } else { -1.0 };
                self.status = format!("Shuttle {:.0}x", self.shuttle_rate);
            }
            if i.key_pressed(egui::Key::K) {
                self.is_playing = false;
                self.shuttle_rate = 1.0;
                self.status = "Paused".to_string();
            }
            if i.key_pressed(egui::Key::L) {
                self.is_playing = true;
                self.shuttle_rate = if self.shuttle_rate > 0.0 { (self.shuttle_rate * 2.0).min(4.0) } else { 1.0 };
                self.status = format!("Shuttle {:.0}x", self.shuttle_rate);
            }
            if i.key_pressed(egui::Key::ArrowLeft) {
                self.is_playing = false;
                self.play_time = (self.play_time - frame_step).max(0.0);
            }
            if i.key_pressed(egui::Key::ArrowRight) {
                self.is_playing = false;
                self.play_time = (self.play_time + frame_step).min(total);
            }
            if i.key_pressed(egui::Key::Home) { self.play_time = 0.0; }
            if i.key_pressed(egui::Key::End) { self.play_time = total; }
            if i.key_pressed(egui::Key::V) { self.tool = Tool::Select; }
            if i.key_pressed(egui::Key::C) { self.tool = Tool::Razor; }
            if i.key_pressed(egui::Key::N) {
                self.snap_enabled = !self.snap_enabled;
                self.status = format!("Snap {}", if self.snap_enabled { "ON" } else { "OFF" });
            }
            if i.key_pressed(egui::Key::I) {
                self.mark_in = Some(self.play_time);
                self.status = format!("In @ {}", format_smpte(self.play_time, fps));
            }
            if i.key_pressed(egui::Key::O) {
                self.mark_out = Some(self.play_time);
                self.status = format!("Out @ {}", format_smpte(self.play_time, fps));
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
                self.status = format!("Marker @ {}", format_smpte(self.play_time, fps));
            }
            if i.key_pressed(egui::Key::S) && !self.v1_locked {
                if self.state.apply_command(EditorCommand::SplitClip { index: self.selected_idx }).is_ok() {
                    self.status = format!("Split clip {:02}", self.selected_idx + 1);
                }
            }
            if (i.key_pressed(egui::Key::Delete) || i.key_pressed(egui::Key::Backspace)) && !self.v1_locked {
                if let Ok(p) = self.state.apply_command(EditorCommand::DeleteClip { index: self.selected_idx }) {
                    self.selected_idx = self.selected_idx.min(p.clips.len().saturating_sub(1));
                    self.status = "Deleted clip".to_string();
                }
            }
        });
    }
}

fn format_smpte(sec: f64, fps: f64) -> String {
    let s = sec.max(0.0);
    let mins = (s / 60.0).floor() as u32;
    let secs = (s % 60.0).floor() as u32;
    let frames = ((s % 1.0) * fps.max(1.0)).floor() as u32;
    format!("00:{:02}:{:02}:{:02}", mins, secs, frames)
}

impl eframe::App for AetherGui {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        let now = Instant::now();
        let dt = now.duration_since(self.last_tick).as_secs_f64().min(0.1);
        self.last_tick = now;

        let project = self.state.get_project();
        let total = project.total_duration().max(0.1);
        let fps = project.fps as f64;

        self.handle_shortcuts(ctx, total, fps);

        if self.is_playing {
            let start_bound = self.mark_in.unwrap_or(0.0);
            let end_bound = self.mark_out.unwrap_or(total).min(total);
            self.play_time += dt * self.shuttle_rate;
            if self.play_time >= end_bound {
                if self.loop_playback {
                    self.play_time = start_bound;
                } else {
                    self.play_time = end_bound;
                    self.is_playing = false;
                }
            } else if self.play_time < 0.0 {
                self.play_time = 0.0;
                self.is_playing = false;
            }
            if let Some(idx) = project.clips.iter().position(|c| self.play_time >= c.start && self.play_time < c.end) {
                self.selected_idx = idx;
            }
            ctx.request_repaint();
        } else if self.page == Page::Fairlight {
            ctx.request_repaint();
        }

        // Slim Broadcast Top Bar
        egui::TopBottomPanel::top("menu_bar")
            .exact_height(32.0)
            .frame(egui::Frame::new().fill(Color32::from_rgb(19, 19, 22)).inner_margin(Margin::symmetric(10, 4)).stroke(Stroke::new(1.0_f32, HAIRLINE)))
            .show(ctx, |ui| {
                ui.horizontal_centered(|ui| {
                    ui.label(RichText::new("AETHER").strong().size(11.5).color(TEXT_PRI));
                    ui.label(RichText::new("/").color(TEXT_SEC));
                    ui.label(RichText::new(&project.title).size(11.5).color(TEXT_SEC));
                    ui.separator();

                    let bsz = Vec2::new(24.0, 22.0);
                    if icon_button(ui, Icon::Undo, bsz, false, CONTROL_BG, "Undo (Ctrl+Z)").clicked() {
                        let (p, ok) = self.state.undo();
                        if ok {
                            self.selected_idx = self.selected_idx.min(p.clips.len().saturating_sub(1));
                            self.status = "Undo".to_string();
                        }
                    }
                    if icon_button(ui, Icon::Redo, bsz, false, CONTROL_BG, "Redo (Ctrl+Shift+Z)").clicked() {
                        if self.state.redo().1 {
                            self.status = "Redo".to_string();
                        }
                    }
                    if icon_button(ui, Icon::Save, bsz, false, CONTROL_BG, "Save project JSON").clicked() {
                        if let Ok(json) = serde_json::to_string_pretty(&project) {
                            let _ = fs::write("/tmp/aether_project.json", json);
                            self.status = "Saved /tmp/aether_project.json".to_string();
                        }
                    }

                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.label(
                            RichText::new(format!("{}x{} | {}fps", project.width, project.height, project.fps))
                                .monospace()
                                .size(10.0)
                                .color(TEXT_SEC),
                        );
                        ui.separator();
                        ui.label(
                            RichText::new(if self.snap_enabled { "SNAP" } else { "FREE" })
                                .monospace()
                                .size(10.0)
                                .color(if self.snap_enabled { SNAP_COL } else { TEXT_SEC }),
                        );
                        ui.separator();
                        ui.label(RichText::new(&self.status).size(10.5).color(TEXT_SEC));
                    });
                });
            });

        // Bottom DaVinci Resolve Workspace Switcher (Icon above Label + Orange Active Line)
        egui::TopBottomPanel::bottom("page_bar")
            .exact_height(46.0)
            .frame(egui::Frame::new().fill(Color32::from_rgb(17, 17, 19)).inner_margin(Margin::symmetric(8, 3)).stroke(Stroke::new(1.0_f32, HAIRLINE)))
            .show(ctx, |ui| {
                ui.horizontal_centered(|ui| {
                    let pages = [
                        (Page::Edit, Icon::PageEdit, "Edit", "Edit Page (1)"),
                        (Page::Color, Icon::PageColor, "Color", "Color Page (2)"),
                        (Page::Fairlight, Icon::PageFairlight, "Fairlight", "Fairlight Audio (3)"),
                        (Page::Ai, Icon::PageAi, "AI", "AI Command Console (4)"),
                        (Page::Deliver, Icon::PageDeliver, "Deliver", "Deliver / Export (5)"),
                    ];
                    let btn_w = 78.0_f32;
                    let total_w = btn_w * pages.len() as f32 + 4.0 * (pages.len() as f32 - 1.0);
                    let pad = ((ui.available_width() - total_w) * 0.5).max(0.0);
                    ui.add_space(pad);

                    for (page, icon, label, tip) in pages {
                        let active = self.page == page;
                        let (rect, resp) = ui.allocate_exact_size(Vec2::new(btn_w, 38.0), Sense::click());
                        let bg = if active {
                            Color32::from_rgb(32, 32, 38)
                        } else if resp.hovered() {
                            Color32::from_rgb(24, 24, 29)
                        } else {
                            Color32::TRANSPARENT
                        };
                        let fg = if active { TEXT_PRI } else if resp.hovered() { Color32::from_rgb(198, 198, 206) } else { TEXT_SEC };

                        let p = ui.painter();
                        p.rect_filled(rect, CornerRadius::same(2), bg);
                        let icon_rect = Rect::from_center_size(Pos2::new(rect.center().x, rect.top() + 14.0), Vec2::splat(20.0));
                        paint_icon(p, icon_rect, icon, if active { TEXT_PRI } else { fg });
                        p.text(Pos2::new(rect.center().x, rect.bottom() - 8.0), egui::Align2::CENTER_CENTER, label, egui::FontId::proportional(10.0), fg);
                        if active {
                            p.line_segment(
                                [Pos2::new(rect.left() + 10.0, rect.bottom() - 1.0), Pos2::new(rect.right() - 10.0, rect.bottom() - 1.0)],
                                Stroke::new(2.0_f32, PLAYHEAD_COL),
                            );
                        }
                        if resp.on_hover_text(tip).clicked() {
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
                        ui.label(RichText::new("AI COMMAND CONSOLE").monospace().size(11.5).strong().color(TEXT_PRI));
                        ui.label(RichText::new("Natural-language edits mapped to typed EditorCommand ops with full Undo/Redo.").size(11.0).color(TEXT_SEC));
                        ui.add_space(6.0);
                        ui.separator();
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
                                ui.label(RichText::new(line).monospace().size(10.5).color(TEXT_SEC));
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
            Page::Edit => self.show_edit_page(ctx, &project, total, fps),
        }
    }
}

impl AetherGui {
    fn show_edit_page(&mut self, ctx: &egui::Context, project: &Project, total: f64, fps: f64) {
        // Resizable Multi-Track Timeline Dock
        egui::TopBottomPanel::bottom("timeline_dock")
            .resizable(true)
            .default_height(216.0)
            .min_height(160.0)
            .max_height(360.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::symmetric(8, 5)).stroke(Stroke::new(1.0_f32, HAIRLINE)))
            .show(ctx, |ui| {
                // DaVinci Resolve Icon Toolbar
                ui.horizontal(|ui| {
                    let bsz = Vec2::new(24.0, 22.0);
                    if icon_button(ui, Icon::Select, bsz, self.tool == Tool::Select, Color32::from_rgb(56, 76, 102), "Selection Mode (V)").clicked() {
                        self.tool = Tool::Select;
                    }
                    if icon_button(ui, Icon::Razor, bsz, self.tool == Tool::Razor, Color32::from_rgb(96, 56, 46), "Blade Edit Mode (C)").clicked() {
                        self.tool = Tool::Razor;
                    }
                    ui.separator();
                    if icon_button(ui, Icon::Split, bsz, false, CONTROL_BG, "Split Clip (S)").clicked() && !self.v1_locked {
                        match self.state.apply_command(EditorCommand::SplitClip { index: self.selected_idx }) {
                            Ok(_) => self.status = format!("Split clip {:02}", self.selected_idx + 1),
                            Err(e) => self.status = e.to_string(),
                        }
                    }
                    if icon_button(ui, Icon::Marker, bsz, false, CONTROL_BG, "Add Marker (M)").clicked() {
                        let _ = self.state.apply_command(EditorCommand::AddMarker {
                            time: self.play_time,
                            label: format!("M@{:.1}s", self.play_time),
                        });
                        self.status = format!("Marker @ {}", format_smpte(self.play_time, fps));
                    }
                    if icon_button(ui, Icon::Magnet, bsz, self.snap_enabled, Color32::from_rgb(88, 72, 34), "Snapping (N)").clicked() {
                        self.snap_enabled = !self.snap_enabled;
                        self.status = format!("Snap {}", if self.snap_enabled { "ON" } else { "OFF" });
                    }
                    ui.separator();
                    if icon_button(ui, Icon::Trash, bsz, false, CONTROL_BG, "Delete Selected Clip (Del)").clicked() && !self.v1_locked {
                        if let Ok(p) = self.state.apply_command(EditorCommand::DeleteClip { index: self.selected_idx }) {
                            self.selected_idx = self.selected_idx.min(p.clips.len().saturating_sub(1));
                        }
                    }

                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        if icon_button(ui, Icon::Fit, bsz, false, CONTROL_BG, "Fit Timeline").clicked() {
                            self.timeline_zoom = 1.0;
                        }
                        if icon_button(ui, Icon::ZoomIn, bsz, false, CONTROL_BG, "Zoom In").clicked() {
                            self.timeline_zoom = (self.timeline_zoom + 0.25).min(3.0);
                        }
                        ui.add(egui::Slider::new(&mut self.timeline_zoom, 0.7..=3.0).show_value(false));
                        if icon_button(ui, Icon::ZoomOut, bsz, false, CONTROL_BG, "Zoom Out").clicked() {
                            self.timeline_zoom = (self.timeline_zoom - 0.25).max(0.7);
                        }
                    });
                });

                ui.add_space(4.0);

                let header_w = 82.0_f32;
                let row_ruler_h = 20.0_f32;
                let row_v1_h = 48.0_f32;
                let row_t1_h = 24.0_f32;
                let row_a1_h = 34.0_f32;
                let row_m1_h = 22.0_f32;
                let gap = 3.0_f32;
                let total_h = row_ruler_h + row_v1_h + row_t1_h + row_a1_h + row_m1_h + gap * 4.0;

                ui.horizontal_top(|ui| {
                    // Track Headers with crisp Resolve icons
                    ui.vertical(|ui| {
                        ui.set_width(header_w);
                        ui.allocate_exact_size(Vec2::new(header_w, row_ruler_h), Sense::hover());
                        ui.add_space(gap);

                        // V1 header
                        let (vr, _) = ui.allocate_exact_size(Vec2::new(header_w, row_v1_h), Sense::hover());
                        ui.painter().rect(vr, CornerRadius::same(2), CONTROL_BG, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);
                        ui.painter().rect_filled(Rect::from_min_size(vr.left_top(), Vec2::new(3.0, vr.height())), CornerRadius::ZERO, Color32::from_rgb(76, 126, 178));
                        ui.painter().text(vr.left_top() + Vec2::new(10.0, 8.0), egui::Align2::LEFT_TOP, "V1", egui::FontId::monospace(10.5), TEXT_PRI);
                        let eye_r = Rect::from_min_size(vr.right_bottom() - Vec2::new(42.0, 20.0), Vec2::splat(16.0));
                        let lock_r = Rect::from_min_size(vr.right_bottom() - Vec2::new(22.0, 20.0), Vec2::splat(16.0));
                        paint_icon(ui.painter(), eye_r, if self.v1_visible { Icon::Eye } else { Icon::EyeOff }, if self.v1_visible { TEXT_PRI } else { Color32::from_rgb(160, 86, 86) });
                        paint_icon(ui.painter(), lock_r, if self.v1_locked { Icon::Lock } else { Icon::Unlock }, if self.v1_locked { PLAYHEAD_COL } else { TEXT_SEC });
                        if ui.interact(eye_r, ui.id().with("v1_eye"), Sense::click()).on_hover_text("Toggle V1 Visibility").clicked() {
                            self.v1_visible = !self.v1_visible;
                        }
                        if ui.interact(lock_r, ui.id().with("v1_lock"), Sense::click()).on_hover_text("Lock V1 Track").clicked() {
                            self.v1_locked = !self.v1_locked;
                        }
                        ui.add_space(gap);

                        // T1 header
                        let (tr, _) = ui.allocate_exact_size(Vec2::new(header_w, row_t1_h), Sense::hover());
                        ui.painter().rect(tr, CornerRadius::same(2), CONTROL_BG, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);
                        ui.painter().rect_filled(Rect::from_min_size(tr.left_top(), Vec2::new(3.0, tr.height())), CornerRadius::ZERO, Color32::from_rgb(148, 112, 188));
                        ui.painter().text(tr.left_center() + Vec2::new(10.0, 0.0), egui::Align2::LEFT_CENTER, "T1", egui::FontId::monospace(10.0), TEXT_PRI);
                        let t_eye_r = Rect::from_min_size(tr.right_center() - Vec2::new(22.0, 8.0), Vec2::splat(16.0));
                        paint_icon(ui.painter(), t_eye_r, if self.t1_visible { Icon::Eye } else { Icon::EyeOff }, if self.t1_visible { TEXT_PRI } else { TEXT_SEC });
                        if ui.interact(t_eye_r, ui.id().with("t1_eye"), Sense::click()).on_hover_text("Toggle Captions").clicked() {
                            self.t1_visible = !self.t1_visible;
                        }
                        ui.add_space(gap);

                        // A1 header
                        let (ar, _) = ui.allocate_exact_size(Vec2::new(header_w, row_a1_h), Sense::hover());
                        ui.painter().rect(ar, CornerRadius::same(2), CONTROL_BG, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);
                        ui.painter().rect_filled(Rect::from_min_size(ar.left_top(), Vec2::new(3.0, ar.height())), CornerRadius::ZERO, Color32::from_rgb(78, 178, 128));
                        ui.painter().text(ar.left_center() + Vec2::new(10.0, 0.0), egui::Align2::LEFT_CENTER, "A1", egui::FontId::monospace(10.0), TEXT_PRI);
                        let a_mute_r = Rect::from_min_size(ar.right_center() - Vec2::new(22.0, 8.0), Vec2::splat(16.0));
                        paint_icon(ui.painter(), a_mute_r, if self.mixer.vo_muted { Icon::Mute } else { Icon::Volume }, if self.mixer.vo_muted { PLAYHEAD_COL } else { TEXT_PRI });
                        if ui.interact(a_mute_r, ui.id().with("a1_mute"), Sense::click()).on_hover_text("Mute A1").clicked() {
                            self.mixer.vo_muted = !self.mixer.vo_muted;
                        }
                        ui.add_space(gap);

                        // M1 header
                        let (mr, _) = ui.allocate_exact_size(Vec2::new(header_w, row_m1_h), Sense::hover());
                        ui.painter().rect(mr, CornerRadius::same(2), CONTROL_BG, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);
                        ui.painter().rect_filled(Rect::from_min_size(mr.left_top(), Vec2::new(3.0, mr.height())), CornerRadius::ZERO, Color32::from_rgb(84, 152, 198));
                        ui.painter().text(mr.left_center() + Vec2::new(10.0, 0.0), egui::Align2::LEFT_CENTER, "M1", egui::FontId::monospace(10.0), TEXT_PRI);
                        let m_mute_r = Rect::from_min_size(mr.right_center() - Vec2::new(22.0, 8.0), Vec2::splat(16.0));
                        paint_icon(ui.painter(), m_mute_r, if self.mixer.score_muted { Icon::Mute } else { Icon::Volume }, if self.mixer.score_muted { PLAYHEAD_COL } else { TEXT_PRI });
                        if ui.interact(m_mute_r, ui.id().with("m1_mute"), Sense::click()).on_hover_text("Mute M1").clicked() {
                            self.mixer.score_muted = !self.mixer.score_muted;
                        }
                    });

                    // Scrollable Timeline Canvas
                    egui::ScrollArea::horizontal().show(ui, |ui| {
                        let track_w = ui.available_width().max(640.0) * self.timeline_zoom;
                        let (canvas, c_resp) = ui.allocate_exact_size(Vec2::new(track_w, total_h), Sense::click_and_drag());
                        let p = ui.painter();

                        p.rect_filled(canvas, CornerRadius::same(2), WELL_BG);

                        let y_ruler = canvas.top();
                        let y_v1 = y_ruler + row_ruler_h + gap;
                        let y_t1 = y_v1 + row_v1_h + gap;
                        let y_a1 = y_t1 + row_t1_h + gap;
                        let y_m1 = y_a1 + row_a1_h + gap;

                        // Ruler + In/Out range + markers
                        let ruler_rect = Rect::from_min_size(Pos2::new(canvas.left(), y_ruler), Vec2::new(track_w, row_ruler_h));
                        p.rect_filled(ruler_rect, CornerRadius::ZERO, Color32::from_rgb(22, 22, 25));

                        if self.mark_in.is_some() || self.mark_out.is_some() {
                            let i_t = self.mark_in.unwrap_or(0.0).clamp(0.0, total);
                            let o_t = self.mark_out.unwrap_or(total).clamp(i_t, total);
                            let x1 = canvas.left() + (i_t / total) as f32 * track_w;
                            let x2 = canvas.left() + (o_t / total) as f32 * track_w;
                            p.rect_filled(
                                Rect::from_min_max(Pos2::new(x1, y_ruler), Pos2::new(x2, y_ruler + row_ruler_h)),
                                CornerRadius::ZERO,
                                Color32::from_rgba_unmultiplied(235, 188, 62, 55),
                            );
                        }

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
                                Color32::from_rgb(92, 168, 240),
                                Stroke::NONE,
                            ));
                        }

                        // Handle ongoing edge-trim drag
                        self.snap_line_time = None;
                        if let Some((clip_idx, start_x, start_dur)) = self.trim_drag {
                            if c_resp.dragged() {
                                if let Some(pos) = ctx.pointer_interact_pos() {
                                    let dt_sec = ((pos.x - start_x) / track_w) as f64 * total;
                                    let raw_dur = (start_dur + dt_sec).clamp(1.0, 30.0);
                                    let _ = self.state.apply_command(EditorCommand::SetClipDuration { index: clip_idx, duration: raw_dur });
                                    self.status = format!("Trim clip {:02} -> {:.2}s", clip_idx + 1, raw_dur);
                                }
                            } else {
                                self.trim_drag = None;
                            }
                        } else if c_resp.clicked() || c_resp.dragged() {
                            if let Some(pos) = c_resp.interact_pointer_pos() {
                                if pos.y <= y_ruler + row_ruler_h {
                                    let raw_t = (((pos.x - canvas.left()) / track_w).clamp(0.0, 1.0) as f64) * total;
                                    let (st, snapped) = self.snap_time(project, raw_t, 0.22);
                                    self.play_time = st;
                                    self.snap_line_time = snapped;
                                }
                            }
                        }

                        // V1 Clips + Right-Edge Trim Handles
                        let mut clicked_clip = None;
                        for (idx, clip) in project.clips.iter().enumerate() {
                            let x0 = canvas.left() + (clip.start / total) as f32 * track_w;
                            let w = ((clip.duration() / total) as f32 * track_w - 2.0).max(20.0);
                            let rect = Rect::from_min_size(Pos2::new(x0, y_v1), Vec2::new(w, row_v1_h));
                            let active = idx == self.selected_idx;

                            let fill = if !self.v1_visible {
                                Color32::from_rgb(28, 30, 34)
                            } else if active {
                                Color32::from_rgb(54, 78, 108)
                            } else {
                                V1_FILL
                            };
                            p.rect(
                                rect,
                                CornerRadius::same(2),
                                fill,
                                Stroke::new(if active { 1.5_f32 } else { 1.0_f32 }, if active { SEL_COL } else { Color32::from_rgb(66, 88, 114) }),
                                egui::StrokeKind::Inside,
                            );
                            p.rect_filled(Rect::from_min_size(rect.left_top(), Vec2::new(w, 15.0)), CornerRadius::ZERO, Color32::from_black_alpha(65));
                            p.text(rect.left_top() + Vec2::new(5.0, 2.0), egui::Align2::LEFT_TOP, format!("{:02} {}", idx + 1, clip.subtitle.chars().take(14).collect::<String>()), egui::FontId::monospace(9.0), TEXT_PRI);
                            p.text(rect.left_bottom() + Vec2::new(5.0, -4.0), egui::Align2::LEFT_BOTTOM, format!("{:.1}s", clip.duration()), egui::FontId::monospace(9.0), Color32::from_rgb(198, 210, 224));

                            // Subtle right-edge trim handle indicator
                            let edge_rect = Rect::from_min_max(Pos2::new(rect.right() - 7.0, rect.top()), rect.right_bottom());
                            if !self.v1_locked && c_resp.drag_started() {
                                if let Some(pos) = ctx.pointer_interact_pos() {
                                    if edge_rect.contains(pos) {
                                        self.trim_drag = Some((idx, pos.x, clip.duration()));
                                    }
                                }
                            }
                            if active {
                                p.rect_filled(Rect::from_min_max(Pos2::new(rect.right() - 3.0, rect.top() + 4.0), Pos2::new(rect.right() - 1.0, rect.bottom() - 4.0)), CornerRadius::ZERO, SEL_COL);
                            }

                            if c_resp.clicked() && self.trim_drag.is_none() {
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
                            p.rect(rect, CornerRadius::same(2), if self.t1_visible { T1_FILL } else { Color32::from_rgb(30, 28, 34) }, Stroke::new(1.0_f32, Color32::from_rgb(104, 84, 128)), egui::StrokeKind::Inside);
                            p.text(rect.left_center() + Vec2::new(5.0, 0.0), egui::Align2::LEFT_CENTER, clip.text.chars().take(24).collect::<String>(), egui::FontId::proportional(9.5), Color32::from_rgb(225, 214, 240));
                        }

                        // A1 Voice-Over Waveform Track
                        let a1_rect = Rect::from_min_size(Pos2::new(canvas.left(), y_a1), Vec2::new(track_w, row_a1_h));
                        p.rect(a1_rect, CornerRadius::same(2), A1_FILL, Stroke::new(1.0_f32, Color32::from_rgb(56, 108, 84)), egui::StrokeKind::Inside);
                        if !self.a1_peaks.is_empty() {
                            let n = self.a1_peaks.len();
                            let bar_step = track_w / n as f32;
                            let mid_y = a1_rect.center().y;
                            let wave_col = if self.mixer.vo_muted { Color32::from_rgba_unmultiplied(120, 130, 126, 75) } else { Color32::from_rgb(102, 212, 152) };
                            for (i, &peak) in self.a1_peaks.iter().enumerate() {
                                let bx = a1_rect.left() + i as f32 * bar_step + bar_step * 0.5;
                                let bh = (peak * (row_a1_h - 8.0)).max(2.0) * 0.5;
                                p.line_segment([Pos2::new(bx, mid_y - bh), Pos2::new(bx, mid_y + bh)], Stroke::new((bar_step * 0.45).max(1.0_f32), wave_col));
                            }
                        }

                        // M1 Score Track
                        let m1_rect = Rect::from_min_size(Pos2::new(canvas.left(), y_m1), Vec2::new(track_w, row_m1_h));
                        p.rect(m1_rect, CornerRadius::same(2), M1_FILL, Stroke::new(1.0_f32, Color32::from_rgb(54, 92, 114)), egui::StrokeKind::Inside);
                        p.text(m1_rect.left_center() + Vec2::new(6.0, 0.0), egui::Align2::LEFT_CENTER, if self.mixer.score_muted { "Ambient Score (Muted)" } else { "Ambient Score · Auto-Ducked" }, egui::FontId::monospace(9.5), Color32::from_rgb(168, 214, 240));

                        // Magnetic Snap Indicator Line
                        if let Some(st) = self.snap_line_time {
                            let sx = canvas.left() + (st / total).clamp(0.0, 1.0) as f32 * track_w;
                            p.line_segment([Pos2::new(sx, y_ruler), Pos2::new(sx, canvas.bottom())], Stroke::new(1.0_f32, SNAP_COL));
                        }

                        // Continuous Vertical Playhead Needle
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
                    ui.selectable_value(&mut self.bin_tab, BinTab::Media, RichText::new("Media Pool").size(11.0));
                    ui.selectable_value(&mut self.bin_tab, BinTab::Script, RichText::new("Script").size(11.0));
                });
                ui.separator();

                if self.bin_tab == BinTab::Media {
                    ui.horizontal(|ui| {
                        ui.add(egui::TextEdit::singleline(&mut self.media_path_input).hint_text("/path/to/media.mp4").desired_width(162.0));
                        if ui.small_button("Import").clicked() {
                            self.import_media_path();
                        }
                    });
                    if !self.imported_media.is_empty() {
                        ui.add_space(4.0);
                        for (name, dur) in &self.imported_media {
                            ui.label(RichText::new(format!("{}  ({:.1}s)", name, dur)).monospace().size(10.0).color(TEXT_SEC));
                        }
                    }
                    ui.separator();
                    ui.label(RichText::new("MASTER  /  CLIPS").monospace().size(9.5).color(TEXT_SEC));
                    egui::ScrollArea::vertical().show(ui, |ui| {
                        for (idx, clip) in project.clips.iter().enumerate() {
                            let active = idx == self.selected_idx;
                            if ui.selectable_label(active, RichText::new(format!("{:02}  {}   {:.1}s", idx + 1, clip.subtitle, clip.duration())).monospace().size(10.5)).clicked() {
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

        // Resizable Right Collapsible DaVinci Resolve Inspector
        egui::SidePanel::right("inspector_panel")
            .resizable(true)
            .default_width(272.0)
            .min_width(220.0)
            .max_width(380.0)
            .frame(egui::Frame::new().fill(PANEL_BG).inner_margin(Margin::same(8)).stroke(Stroke::new(1.0_f32, HAIRLINE)))
            .show(ctx, |ui| {
                ui.label(RichText::new("INSPECTOR").monospace().size(10.5).strong().color(TEXT_PRI));
                ui.separator();

                egui::ScrollArea::vertical().show(ui, |ui| {
                    if let Some(clip) = project.clips.get(self.selected_idx).cloned() {
                        ui.label(RichText::new(format!("Clip {:02}  ·  {}", self.selected_idx + 1, clip.subtitle)).monospace().size(10.5).color(SEL_COL));
                        ui.add_space(6.0);

                        egui::CollapsingHeader::new(RichText::new("Composite & Timing").size(11.0).strong())
                            .default_open(true)
                            .show(ui, |ui| {
                                let mut dur = clip.duration();
                                if ui.add(egui::Slider::new(&mut dur, 1.0..=30.0).text("Duration (s)")).changed() {
                                    let _ = self.state.apply_command(EditorCommand::SetClipDuration { index: self.selected_idx, duration: dur });
                                }
                                ui.horizontal(|ui| {
                                    ui.label(RichText::new("Motion").size(10.5).color(TEXT_SEC));
                                    for (m, lbl) in [(Motion::ZoomIn, "In"), (Motion::ZoomOut, "Out"), (Motion::PanLeft, "L"), (Motion::PanRight, "R")] {
                                        if ui.selectable_label(clip.motion == m, lbl).clicked() {
                                            let _ = self.state.apply_command(EditorCommand::SetClipMotion { index: self.selected_idx, motion: m });
                                        }
                                    }
                                });
                                ui.horizontal(|ui| {
                                    ui.label(RichText::new("Transition").size(10.5).color(TEXT_SEC));
                                    if ui.selectable_label(clip.transition == Transition::Cut, "Cut").clicked() {
                                        let _ = self.state.apply_command(EditorCommand::SetTransitionAll { transition: Transition::Cut });
                                    }
                                    if ui.selectable_label(clip.transition == Transition::Fade, "Fade").clicked() {
                                        let _ = self.state.apply_command(EditorCommand::SetTransitionAll { transition: Transition::Fade });
                                    }
                                });
                            });

                        egui::CollapsingHeader::new(RichText::new("Color").size(11.0).strong())
                            .default_open(true)
                            .show(ui, |ui| {
                                let mut grade = clip.grade.clone();
                                let b = ui.add(egui::Slider::new(&mut grade.brightness, 0.5..=1.5).text("Lift")).changed();
                                let c = ui.add(egui::Slider::new(&mut grade.contrast, 0.6..=1.6).text("Gamma")).changed();
                                let s = ui.add(egui::Slider::new(&mut grade.saturation, 0.0..=1.8).text("Gain")).changed();
                                if b || c || s {
                                    let _ = self.state.apply_command(EditorCommand::SetClipGrade { index: self.selected_idx, grade });
                                }
                                if ui.small_button("Open Color Page").clicked() {
                                    self.page = Page::Color;
                                }
                            });

                        egui::CollapsingHeader::new(RichText::new("Clip Order").size(11.0).strong())
                            .default_open(false)
                            .show(ui, |ui| {
                                ui.horizontal(|ui| {
                                    if ui.small_button("Move Up").clicked() && self.selected_idx > 0 && !self.v1_locked {
                                        let _ = self.state.apply_command(EditorCommand::MoveClip { from: self.selected_idx, to: self.selected_idx - 1 });
                                        self.selected_idx -= 1;
                                    }
                                    if ui.small_button("Move Down").clicked() && self.selected_idx + 1 < project.clips.len() && !self.v1_locked {
                                        let _ = self.state.apply_command(EditorCommand::MoveClip { from: self.selected_idx, to: self.selected_idx + 1 });
                                        self.selected_idx += 1;
                                    }
                                });
                            });
                    }

                    ui.add_space(6.0);
                    egui::CollapsingHeader::new(RichText::new("AI Quick Edit").size(11.0).strong())
                        .default_open(true)
                        .show(ui, |ui| {
                            ui.horizontal(|ui| {
                                let resp = ui.add(egui::TextEdit::singleline(&mut self.ai_prompt).hint_text("split shot 1, fade all...").desired_width(192.0));
                                let enter = resp.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter));
                                if ui.small_button("Run").clicked() || enter {
                                    let p = self.ai_prompt.clone();
                                    self.ai_prompt.clear();
                                    self.run_ai_text(&p);
                                }
                            });
                        });
                });
            });

        // Center Program Monitor
        egui::CentralPanel::default()
            .frame(egui::Frame::new().fill(WELL_BG).inner_margin(Margin::same(12)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.label(RichText::new("Timeline 1").monospace().size(10.5).color(TEXT_SEC));
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        let bsz = Vec2::new(22.0, 20.0);
                        if icon_button(ui, Icon::Aspect, bsz, self.vertical_preview, Color32::from_rgb(56, 76, 102), "Toggle 9:16 Vertical Preview").clicked() {
                            self.vertical_preview = !self.vertical_preview;
                        }
                        if icon_button(ui, Icon::Guides, bsz, self.show_guides, Color32::from_rgb(88, 72, 34), "Toggle Rule-of-Thirds & Safe Guides").clicked() {
                            self.show_guides = !self.show_guides;
                        }
                    });
                });

                let avail_h = (ui.available_height() - 38.0).max(120.0);
                let avail_w = ui.available_width().max(180.0);
                let ratio = if self.vertical_preview { 9.0 / 16.0 } else { 16.0 / 9.0 };
                let target_w = avail_w.min(avail_h * ratio);
                let target_h = target_w / ratio;

                ui.vertical_centered(|ui| {
                    if let Some(clip) = project.clips.get(self.selected_idx) {
                        let (rect, _) = ui.allocate_exact_size(Vec2::new(target_w, target_h), Sense::hover());
                        let p = ui.painter();

                        let br = clip.grade.brightness.clamp(0.5, 1.5);
                        let sat = clip.grade.saturation.clamp(0.0, 1.8);
                        let (base_r, base_g, base_b) = match clip.kind {
                            ClipKind::Map => (18.0, 32.0 + 18.0 * sat.min(1.0), 58.0 + 28.0 * sat.min(1.0)),
                            ClipKind::TitleCard => (16.0, 16.0, 20.0),
                            ClipKind::Photo | ClipKind::Video => (24.0, 26.0, 30.0 + 12.0 * sat.min(1.0)),
                        };
                        let bg = if self.v1_visible {
                            Color32::from_rgb(
                                (base_r * br).clamp(6.0, 95.0) as u8,
                                (base_g * br).clamp(6.0, 115.0) as u8,
                                (base_b * br).clamp(6.0, 135.0) as u8,
                            )
                        } else {
                            Color32::BLACK
                        };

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

                        if self.v1_visible {
                            p.text(rect.center_top() + Vec2::new(0.0, target_h * 0.30), egui::Align2::CENTER_CENTER, &clip.subtitle, egui::FontId::monospace(13.0), SEL_COL);
                        }
                        if self.t1_visible {
                            p.text(rect.center(), egui::Align2::CENTER_CENTER, &clip.text, egui::FontId::proportional((target_w * 0.036).clamp(13.0, 22.0)), TEXT_PRI);
                        }
                        p.text(rect.left_bottom() + Vec2::new(10.0, -8.0), egui::Align2::LEFT_BOTTOM, format!("{:.1}s - {:.1}s", clip.start, clip.end), egui::FontId::monospace(10.0), TEXT_SEC);
                    }
                });

                // DaVinci Resolve Vector Transport Strip
                ui.add_space(6.0);
                ui.horizontal(|ui| {
                    ui.label(RichText::new(format_smpte(self.play_time, fps)).monospace().size(12.0).color(PLAYHEAD_COL));
                    ui.with_layout(egui::Layout::centered_and_justified(egui::Direction::LeftToRight), |ui| {
                        ui.horizontal(|ui| {
                            let bsz = Vec2::new(26.0, 22.0);
                            if icon_button(ui, Icon::MarkIn, bsz, self.mark_in.is_some(), Color32::from_rgb(88, 72, 34), "Mark In (I)").clicked() {
                                self.mark_in = Some(self.play_time);
                            }
                            if icon_button(ui, Icon::FirstFrame, bsz, false, CONTROL_BG, "First Frame (Home)").clicked() {
                                self.play_time = 0.0;
                            }
                            if icon_button(ui, Icon::StepBack, bsz, false, CONTROL_BG, "Step Back 1 Frame (Left)").clicked() {
                                self.is_playing = false;
                                self.play_time = (self.play_time - 1.0 / fps).max(0.0);
                            }
                            let play_icon = if self.is_playing { Icon::Pause } else { Icon::Play };
                            if icon_button(ui, play_icon, Vec2::new(32.0, 22.0), self.is_playing, PLAYHEAD_COL, "Play / Pause (Space)").clicked() {
                                self.is_playing = !self.is_playing;
                                self.shuttle_rate = 1.0;
                            }
                            if icon_button(ui, Icon::StepForward, bsz, false, CONTROL_BG, "Step Forward 1 Frame (Right)").clicked() {
                                self.is_playing = false;
                                self.play_time = (self.play_time + 1.0 / fps).min(total);
                            }
                            if icon_button(ui, Icon::LastFrame, bsz, false, CONTROL_BG, "Last Frame (End)").clicked() {
                                self.play_time = total;
                            }
                            if icon_button(ui, Icon::MarkOut, bsz, self.mark_out.is_some(), Color32::from_rgb(88, 72, 34), "Mark Out (O)").clicked() {
                                self.mark_out = Some(self.play_time);
                            }
                            if icon_button(ui, Icon::Loop, bsz, self.loop_playback, Color32::from_rgb(56, 76, 102), "Loop Playback").clicked() {
                                self.loop_playback = !self.loop_playback;
                            }
                        });
                    });
                    ui.label(RichText::new(format_smpte(total, fps)).monospace().size(11.0).color(TEXT_SEC));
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
