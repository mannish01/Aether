use aether_app::AppState;
use eframe::egui::{self, Color32, CornerRadius, Margin, Pos2, Rect, RichText, Stroke, Vec2};
use std::path::Path;

const WELL_BG: Color32 = Color32::from_rgb(15, 15, 17);
const PANEL_BG: Color32 = Color32::from_rgb(26, 26, 29);
const HAIRLINE: Color32 = Color32::from_rgb(46, 46, 52);
const TEXT_PRI: Color32 = Color32::from_rgb(226, 226, 230);
const TEXT_SEC: Color32 = Color32::from_rgb(142, 142, 150);
const ACCENT: Color32 = Color32::from_rgb(235, 92, 52);
const METER_OK: Color32 = Color32::from_rgb(66, 178, 114);
const METER_WARN: Color32 = Color32::from_rgb(218, 162, 52);
const METER_CLIP: Color32 = Color32::from_rgb(214, 68, 68);

pub struct MixerState {
    pub vo_gain: f32,
    pub score_gain: f32,
    pub master_gain: f32,
    pub vo_muted: bool,
    pub score_muted: bool,
    pub auto_duck: bool,
}

impl Default for MixerState {
    fn default() -> Self {
        Self {
            vo_gain: 0.92,
            score_gain: 0.28,
            master_gain: 0.95,
            vo_muted: false,
            score_muted: false,
            auto_duck: true,
        }
    }
}

fn draw_vu_strip(ui: &mut egui::Ui, label: &str, level: f32, muted: bool, base_tint: Color32) {
    let w = 92.0_f32;
    let h = 196.0_f32;
    let (rect, _) = ui.allocate_exact_size(Vec2::new(w, h), egui::Sense::hover());
    let p = ui.painter();

    p.rect(rect, CornerRadius::same(2), WELL_BG, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);

    // Subtle dB scale labels on the left
    for (frac, db) in [(0.92, "0"), (0.72, "-6"), (0.5, "-12"), (0.28, "-24")] {
        let y = rect.bottom() - 28.0 - (h - 44.0) * frac;
        p.text(
            Pos2::new(rect.left() + 6.0, y),
            egui::Align2::LEFT_CENTER,
            db,
            egui::FontId::monospace(8.0),
            Color32::from_rgb(90, 90, 98),
        );
    }

    let segments = 20;
    let effective = if muted { 0.0 } else { level.clamp(0.0, 1.0) };
    let seg_h = (h - 42.0) / segments as f32;

    for i in 0..segments {
        let frac = (i + 1) as f32 / segments as f32;
        let lit = effective >= frac;
        let col = if i >= 17 {
            METER_CLIP
        } else if i >= 13 {
            METER_WARN
        } else {
            base_tint
        };
        let y = rect.bottom() - 28.0 - (i as f32 * seg_h);
        let seg_l = Rect::from_min_size(Pos2::new(rect.left() + 28.0, y - 4.0), Vec2::new(22.0, 4.0));
        let seg_r = Rect::from_min_size(Pos2::new(rect.left() + 56.0, y - 4.0), Vec2::new(22.0, 4.0));
        let c = if lit { col } else { Color32::from_rgb(28, 28, 33) };
        p.rect_filled(seg_l, CornerRadius::same(1), c);
        p.rect_filled(seg_r, CornerRadius::same(1), c);
    }

    p.line_segment(
        [Pos2::new(rect.left(), rect.bottom() - 20.0), Pos2::new(rect.right(), rect.bottom() - 20.0)],
        Stroke::new(1.0_f32, HAIRLINE),
    );
    p.text(
        rect.center_bottom() - Vec2::new(0.0, 10.0),
        egui::Align2::CENTER_CENTER,
        label,
        egui::FontId::monospace(9.5),
        if muted { METER_CLIP } else { TEXT_PRI },
    );
}

pub fn show_fairlight_page(
    ui: &mut egui::Ui,
    state: &AppState,
    mixer: &mut MixerState,
    is_playing: bool,
    status: &mut String,
) {
    let project = state.get_project();
    let total = project.total_duration().max(4.0);

    ui.label(
        RichText::new("FAIRLIGHT  ·  AUDIO MIXER")
            .monospace()
            .size(11.5)
            .strong()
            .color(TEXT_PRI),
    );
    ui.label(
        RichText::new("Channel faders, peak meters, sidechain ducking, and local ambient bed synthesis.")
            .color(TEXT_SEC)
            .size(11.0),
    );
    ui.add_space(6.0);
    ui.separator();
    ui.add_space(10.0);

    let pulse = if is_playing {
        ((ui.input(|i| i.time) * 7.0).sin().abs() * 0.35 + 0.55) as f32
    } else {
        0.16
    };

    egui::Frame::new()
        .fill(PANEL_BG)
        .stroke(Stroke::new(1.0_f32, HAIRLINE))
        .corner_radius(CornerRadius::same(2))
        .inner_margin(Margin::same(14))
        .show(ui, |ui| {
            ui.horizontal(|ui| {
                ui.spacing_mut().item_spacing.x = 16.0;

                ui.vertical(|ui| {
                    draw_vu_strip(ui, "A1 VOICE", mixer.vo_gain * pulse, mixer.vo_muted, METER_OK);
                    ui.add_space(4.0);
                    ui.add(egui::Slider::new(&mut mixer.vo_gain, 0.0..=1.2).show_value(false));
                    ui.horizontal(|ui| {
                        ui.checkbox(&mut mixer.vo_muted, RichText::new("MUTE").monospace().size(10.0).color(TEXT_SEC));
                        ui.label(RichText::new(format!("{:.0}%", mixer.vo_gain * 100.0)).monospace().size(10.0).color(TEXT_SEC));
                    });
                });

                ui.vertical(|ui| {
                    let duck = if mixer.auto_duck && !mixer.vo_muted { 0.65 } else { 1.0 };
                    draw_vu_strip(ui, "M1 SCORE", mixer.score_gain * pulse * duck, mixer.score_muted, Color32::from_rgb(76, 146, 198));
                    ui.add_space(4.0);
                    ui.add(egui::Slider::new(&mut mixer.score_gain, 0.0..=1.0).show_value(false));
                    ui.horizontal(|ui| {
                        ui.checkbox(&mut mixer.score_muted, RichText::new("MUTE").monospace().size(10.0).color(TEXT_SEC));
                        ui.label(RichText::new(format!("{:.0}%", mixer.score_gain * 100.0)).monospace().size(10.0).color(TEXT_SEC));
                    });
                });

                ui.vertical(|ui| {
                    let master_lvl = ((mixer.vo_gain + mixer.score_gain * 0.4) * 0.72 * mixer.master_gain * pulse).clamp(0.0, 1.0);
                    draw_vu_strip(ui, "BUS MASTER", master_lvl, false, Color32::from_rgb(138, 122, 196));
                    ui.add_space(4.0);
                    ui.add(egui::Slider::new(&mut mixer.master_gain, 0.0..=1.2).show_value(false));
                    ui.label(RichText::new(format!("OUT {:>3.0}%", mixer.master_gain * 100.0)).monospace().size(10.0).color(TEXT_SEC));
                });
            });
        });

    ui.add_space(12.0);
    egui::Frame::new()
        .fill(PANEL_BG)
        .stroke(Stroke::new(1.0_f32, HAIRLINE))
        .corner_radius(CornerRadius::same(2))
        .inner_margin(Margin::same(12))
        .show(ui, |ui| {
            ui.checkbox(
                &mut mixer.auto_duck,
                RichText::new("Auto-ducking  (sidechain compress M1 under A1 voice-over)").size(11.5).color(TEXT_PRI),
            );
            ui.add_space(8.0);
            ui.horizontal(|ui| {
                if ui
                    .add(
                        egui::Button::new(
                            RichText::new(format!("SYNTHESIZE SCORE ({:.1}s .WAV)", total))
                                .monospace()
                                .size(10.5)
                                .color(Color32::WHITE),
                        )
                        .fill(ACCENT)
                        .stroke(Stroke::NONE)
                        .corner_radius(CornerRadius::same(2)),
                    )
                    .clicked()
                {
                    let out = Path::new("/tmp/aether_ambient_score.wav");
                    match state.synthesize_score(out, total) {
                        Ok(_) => *status = format!("Synthesized /tmp/aether_ambient_score.wav ({:.1}s)", total),
                        Err(e) => *status = format!("Score synthesis failed: {}", e),
                    }
                }
                ui.label(RichText::new("/tmp/aether_ambient_score.wav").monospace().size(10.5).color(TEXT_SEC));
            });
        });
}
