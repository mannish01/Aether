use aether_app::AppState;
use eframe::egui::{self, Color32, CornerRadius, Pos2, RichText, Stroke, Vec2};
use std::path::Path;

const BORDER_COL: Color32 = Color32::from_rgb(38, 45, 56);
const ACCENT: Color32 = Color32::from_rgb(35, 99, 245);
const TEXT_MUTED: Color32 = Color32::from_rgb(147, 155, 168);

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

fn draw_vu_strip(ui: &mut egui::Ui, label: &str, level: f32, muted: bool, tint: Color32) {
    let w = 88.0_f32;
    let h = 190.0_f32;
    let (rect, _) = ui.allocate_exact_size(Vec2::new(w, h), egui::Sense::hover());
    let p = ui.painter();

    p.rect(rect, CornerRadius::same(8), Color32::from_rgb(10, 12, 16), Stroke::new(1.0_f32, BORDER_COL), egui::StrokeKind::Inside);

    let segments = 18;
    let effective = if muted { 0.0 } else { level.clamp(0.0, 1.0) };
    let seg_h = (h - 40.0) / segments as f32;

    for i in 0..segments {
        let frac = (i + 1) as f32 / segments as f32;
        let lit = effective >= frac;
        let col = if i >= 15 {
            Color32::from_rgb(239, 68, 68)
        } else if i >= 11 {
            Color32::from_rgb(245, 158, 11)
        } else {
            tint
        };
        let y = rect.bottom() - 26.0 - (i as f32 * seg_h);
        let seg_rect_l = egui::Rect::from_min_size(Pos2::new(rect.left() + 18.0, y - 5.0), Vec2::new(20.0, 4.5));
        let seg_rect_r = egui::Rect::from_min_size(Pos2::new(rect.left() + 48.0, y - 5.0), Vec2::new(20.0, 4.5));
        let c = if lit { col } else { Color32::from_rgb(24, 29, 38) };
        p.rect_filled(seg_rect_l, CornerRadius::same(1), c);
        p.rect_filled(seg_rect_r, CornerRadius::same(1), c);
    }

    p.text(
        rect.center_bottom() - Vec2::new(0.0, 10.0),
        egui::Align2::CENTER_CENTER,
        label,
        egui::FontId::monospace(10.5),
        if muted { Color32::from_rgb(239, 68, 68) } else { Color32::WHITE },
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

    ui.heading(RichText::new("Fairlight Audio Mixer").size(18.0).strong());
    ui.label(RichText::new("Channel faders, live stereo VU meters, sidechain ducking & local ambient score synthesis.").color(TEXT_MUTED).size(12.0));
    ui.add_space(12.0);

    let pulse = if is_playing {
        ((ui.input(|i| i.time) * 7.0).sin().abs() * 0.35 + 0.55) as f32
    } else {
        0.18
    };

    ui.horizontal(|ui| {
        ui.spacing_mut().item_spacing.x = 18.0;

        ui.vertical(|ui| {
            draw_vu_strip(ui, "A1 VOICE", mixer.vo_gain * pulse, mixer.vo_muted, Color32::from_rgb(34, 197, 94));
            ui.add(egui::Slider::new(&mut mixer.vo_gain, 0.0..=1.2).show_value(false));
            ui.checkbox(&mut mixer.vo_muted, "Mute A1");
        });

        ui.vertical(|ui| {
            let duck = if mixer.auto_duck && !mixer.vo_muted { 0.65 } else { 1.0 };
            draw_vu_strip(ui, "M1 SCORE", mixer.score_gain * pulse * duck, mixer.score_muted, Color32::from_rgb(56, 189, 248));
            ui.add(egui::Slider::new(&mut mixer.score_gain, 0.0..=1.0).show_value(false));
            ui.checkbox(&mut mixer.score_muted, "Mute M1");
        });

        ui.vertical(|ui| {
            let master_lvl = ((mixer.vo_gain + mixer.score_gain * 0.4) * 0.72 * mixer.master_gain * pulse).clamp(0.0, 1.0);
            draw_vu_strip(ui, "MASTER", master_lvl, false, Color32::from_rgb(99, 102, 241));
            ui.add(egui::Slider::new(&mut mixer.master_gain, 0.0..=1.2).show_value(false));
            ui.label(RichText::new(format!("{:.0}%", mixer.master_gain * 100.0)).monospace().size(11.0).color(TEXT_MUTED));
        });
    });

    ui.add_space(16.0);
    ui.separator();
    ui.add_space(8.0);

    ui.checkbox(&mut mixer.auto_duck, "Enable Auto-Ducking (sidechain compress M1 under A1 Voice-Over)");
    ui.add_space(10.0);

    if ui
        .add(egui::Button::new(format!("Synthesize Ambient Score ({:.1}s .wav)", total)).fill(ACCENT))
        .clicked()
    {
        let out = Path::new("/tmp/aether_ambient_score.wav");
        match state.synthesize_score(out, total) {
            Ok(_) => *status = format!("Synthesized /tmp/aether_ambient_score.wav ({:.1}s) ✓", total),
            Err(e) => *status = format!("Score synthesis failed: {}", e),
        }
    }
}
