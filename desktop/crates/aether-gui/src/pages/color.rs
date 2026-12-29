use aether_app::AppState;
use aether_core::{ColorGrade, EditorCommand};
use eframe::egui::{self, Color32, CornerRadius, Pos2, RichText, Stroke, Vec2};

const SURFACE_BG: Color32 = Color32::from_rgb(24, 28, 34);
const BORDER_COL: Color32 = Color32::from_rgb(38, 45, 56);
const ACCENT: Color32 = Color32::from_rgb(35, 99, 245);
const ACCENT_SOFT: Color32 = Color32::from_rgb(125, 168, 255);
const TEXT_MUTED: Color32 = Color32::from_rgb(147, 155, 168);

const LUT_PRESETS: &[(&str, f32, f32, f32)] = &[
    ("Rec.709", 1.0, 1.0, 1.0),
    ("Noir B&W", 0.94, 1.32, 0.0),
    ("Warm Film", 1.06, 1.1, 1.22),
    ("Cold Slate", 0.95, 1.2, 0.65),
    ("Bleach", 1.02, 1.4, 0.35),
    ("Moody", 0.82, 1.34, 0.72),
    ("Vivid", 1.08, 1.18, 1.48),
];

fn draw_color_wheel(ui: &mut egui::Ui, label: &str, value: f32, color: Color32) {
    ui.vertical_centered(|ui| {
        let size = 96.0_f32;
        let (rect, _) = ui.allocate_exact_size(Vec2::splat(size), egui::Sense::hover());
        let center = rect.center();
        let radius = size * 0.44;
        let p = ui.painter();

        // Outer ring
        p.circle(center, radius, Color32::from_rgb(14, 17, 22), Stroke::new(2.0_f32, BORDER_COL));
        // Inner crosshairs
        p.line_segment(
            [Pos2::new(center.x - radius + 4.0, center.y), Pos2::new(center.x + radius - 4.0, center.y)],
            Stroke::new(1.0_f32, Color32::from_rgb(42, 50, 64)),
        );
        p.line_segment(
            [Pos2::new(center.x, center.y - radius + 4.0), Pos2::new(center.x, center.y + radius - 4.0)],
            Stroke::new(1.0_f32, Color32::from_rgb(42, 50, 64)),
        );
        // Subtle tinted ring reflecting grade
        p.circle_stroke(center, radius * 0.68, Stroke::new(1.5_f32, color.linear_multiply(0.55)));
        // Indicator puck driven by parameter value
        let norm = (value - 1.0).clamp(-0.5, 0.5);
        let puck = Pos2::new(center.x + norm * radius * 1.1, center.y - norm * radius * 0.45);
        p.circle_filled(puck, 5.5, color);
        p.circle_stroke(puck, 5.5, Stroke::new(1.5_f32, Color32::WHITE));

        ui.add_space(4.0);
        ui.label(RichText::new(label).size(11.5).strong());
        ui.label(RichText::new(format!("{:.2}", value)).monospace().size(10.5).color(ACCENT_SOFT));
    });
}

fn draw_rgb_parade_scope(ui: &mut egui::Ui, grade: &ColorGrade) {
    let w = ui.available_width().max(260.0);
    let h = 112.0_f32;
    let (rect, _) = ui.allocate_exact_size(Vec2::new(w, h), egui::Sense::hover());
    let p = ui.painter();

    p.rect(rect, CornerRadius::same(8), Color32::from_rgb(9, 11, 15), Stroke::new(1.0_f32, BORDER_COL), egui::StrokeKind::Inside);

    // Horizontal IRE reference lines
    for i in 1..4 {
        let y = rect.top() + h * (i as f32 / 4.0);
        p.line_segment(
            [Pos2::new(rect.left() + 6.0, y), Pos2::new(rect.right() - 6.0, y)],
            Stroke::new(0.8_f32, Color32::from_rgb(28, 34, 44)),
        );
    }

    let bars = 48;
    let seg_w = (w - 16.0) / bars as f32;
    for i in 0..bars {
        let t = i as f32 / bars as f32;
        let base_wave = ((t * 14.0).sin() * 0.22 + (t * 6.0).cos() * 0.14 + 0.45).clamp(0.1, 0.92);
        let luma = (base_wave * grade.brightness * grade.contrast).clamp(0.08, 0.95);
        let ch = i % 3;
        let col = match ch {
            0 => Color32::from_rgba_unmultiplied(244, 63, 94, 150),
            1 => Color32::from_rgba_unmultiplied(34, 197, 94, 150),
            _ => Color32::from_rgba_unmultiplied(59, 130, 246, 175),
        };
        let x = rect.left() + 8.0 + i as f32 * seg_w;
        let bar_h = luma * (h - 20.0);
        let top_y = rect.bottom() - 10.0 - bar_h;
        p.line_segment(
            [Pos2::new(x, rect.bottom() - 10.0), Pos2::new(x, top_y)],
            Stroke::new((seg_w * 0.65).max(2.0), col),
        );
    }

    p.text(
        rect.left_top() + Vec2::new(10.0, 8.0),
        egui::Align2::LEFT_TOP,
        "RGB PARADE SCOPE",
        egui::FontId::monospace(10.0),
        TEXT_MUTED,
    );
}

pub fn show_color_page(ui: &mut egui::Ui, state: &AppState, selected_idx: usize, status: &mut String) {
    let project = state.get_project();
    let Some(clip) = project.clips.get(selected_idx).cloned() else {
        ui.label("Select a clip to grade.");
        return;
    };

    ui.heading(RichText::new(format!("Color Grading · Clip #{:02} — {}", selected_idx + 1, clip.subtitle)).size(18.0).strong());
    ui.add_space(6.0);

    // One-click Cinema LUT strip
    ui.horizontal_wrapped(|ui| {
        ui.label(RichText::new("Cinema LUTs:").color(TEXT_MUTED).size(12.0));
        for &(name, b, c, s) in LUT_PRESETS {
            if ui
                .add(egui::Button::new(name).fill(SURFACE_BG).stroke(Stroke::new(1.0_f32, BORDER_COL)))
                .clicked()
            {
                let _ = state.apply_command(EditorCommand::SetClipGrade {
                    index: selected_idx,
                    grade: ColorGrade { brightness: b, contrast: c, saturation: s },
                });
                *status = format!("Applied LUT '{}' to clip #{}", name, selected_idx + 1);
            }
        }
        if ui
            .add(egui::Button::new("Reset").fill(Color32::from_rgb(35, 39, 48)))
            .clicked()
        {
            let _ = state.apply_command(EditorCommand::SetClipGrade {
                index: selected_idx,
                grade: ColorGrade::default(),
            });
            *status = format!("Reset color grade on clip #{}", selected_idx + 1);
        }
    });

    ui.add_space(14.0);

    // 3 DaVinci-style Color Wheels
    ui.columns(3, |cols| {
        draw_color_wheel(&mut cols[0], "LIFT (Brightness)", clip.grade.brightness, Color32::from_rgb(96, 165, 250));
        draw_color_wheel(&mut cols[1], "GAMMA (Contrast)", clip.grade.contrast, Color32::from_rgb(250, 204, 21));
        draw_color_wheel(&mut cols[2], "GAIN (Saturation)", clip.grade.saturation, Color32::from_rgb(244, 63, 94));
    });

    ui.add_space(12.0);

    let mut grade = clip.grade.clone();
    let b_ch = ui.add(egui::Slider::new(&mut grade.brightness, 0.5..=1.5).text("Lift / Brightness")).changed();
    let c_ch = ui.add(egui::Slider::new(&mut grade.contrast, 0.6..=1.6).text("Gamma / Contrast")).changed();
    let s_ch = ui.add(egui::Slider::new(&mut grade.saturation, 0.0..=1.8).text("Gain / Saturation")).changed();
    if b_ch || c_ch || s_ch {
        let _ = state.apply_command(EditorCommand::SetClipGrade {
            index: selected_idx,
            grade: grade.clone(),
        });
    }

    ui.add_space(14.0);
    draw_rgb_parade_scope(ui, &grade);

    ui.add_space(10.0);
    if ui
        .add(egui::Button::new("Apply Grade to All Clips").fill(ACCENT))
        .clicked()
    {
        for i in 0..project.clips.len() {
            let _ = state.apply_command(EditorCommand::SetClipGrade {
                index: i,
                grade: grade.clone(),
            });
        }
        *status = "Applied current color grade to all clips".to_string();
    }
}
