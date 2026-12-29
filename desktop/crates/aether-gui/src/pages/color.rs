use aether_app::AppState;
use aether_core::{ColorGrade, EditorCommand};
use eframe::egui::{self, Color32, CornerRadius, Margin, Pos2, Rect, RichText, Stroke, Vec2};

const WELL_BG: Color32 = Color32::from_rgb(15, 15, 17);
const PANEL_BG: Color32 = Color32::from_rgb(26, 26, 29);
const CONTROL_BG: Color32 = Color32::from_rgb(36, 36, 40);
const HAIRLINE: Color32 = Color32::from_rgb(46, 46, 52);
const TEXT_PRI: Color32 = Color32::from_rgb(226, 226, 230);
const TEXT_SEC: Color32 = Color32::from_rgb(142, 142, 150);
const ACCENT: Color32 = Color32::from_rgb(235, 92, 52);
const SEL_COL: Color32 = Color32::from_rgb(218, 130, 56);

const LUT_PRESETS: &[(&str, f32, f32, f32)] = &[
    ("Rec.709", 1.0, 1.0, 1.0),
    ("Noir B&W", 0.94, 1.32, 0.0),
    ("Warm Film", 1.06, 1.1, 1.22),
    ("Cold Slate", 0.95, 1.2, 0.65),
    ("Bleach", 1.02, 1.4, 0.35),
    ("Moody", 0.82, 1.34, 0.72),
    ("Vivid", 1.08, 1.18, 1.48),
];

fn draw_color_wheel(ui: &mut egui::Ui, label: &str, value: f32, tint: Color32) {
    ui.vertical_centered(|ui| {
        let size = 108.0_f32;
        let (rect, _) = ui.allocate_exact_size(Vec2::splat(size), egui::Sense::hover());
        let center = rect.center();
        let radius = size * 0.44;
        let p = ui.painter();

        // Outer matte wheel housing
        p.circle(center, radius, WELL_BG, Stroke::new(1.0_f32, HAIRLINE));
        // Subtle ring grid
        p.circle_stroke(center, radius * 0.66, Stroke::new(1.0_f32, Color32::from_rgb(38, 38, 44)));
        p.circle_stroke(center, radius * 0.33, Stroke::new(1.0_f32, Color32::from_rgb(32, 32, 38)));
        // Crosshairs
        p.line_segment(
            [Pos2::new(center.x - radius + 4.0, center.y), Pos2::new(center.x + radius - 4.0, center.y)],
            Stroke::new(1.0_f32, Color32::from_rgb(38, 38, 44)),
        );
        p.line_segment(
            [Pos2::new(center.x, center.y - radius + 4.0), Pos2::new(center.x, center.y + radius - 4.0)],
            Stroke::new(1.0_f32, Color32::from_rgb(38, 38, 44)),
        );
        // Active parameter ring
        p.circle_stroke(center, radius * 0.78, Stroke::new(1.5_f32, tint.linear_multiply(0.45)));
        // Precision crosshair puck
        let norm = (value - 1.0).clamp(-0.5, 0.5);
        let puck = Pos2::new(center.x + norm * radius * 1.1, center.y - norm * radius * 0.42);
        p.circle_filled(puck, 4.0, tint);
        p.circle_stroke(puck, 4.5, Stroke::new(1.0_f32, TEXT_PRI));

        ui.add_space(5.0);
        ui.label(RichText::new(label).size(10.5).strong().color(TEXT_PRI));
        ui.label(RichText::new(format!("{:.2}", value)).monospace().size(10.5).color(SEL_COL));
    });
}

fn draw_rgb_parade_scope(ui: &mut egui::Ui, grade: &ColorGrade) {
    let w = ui.available_width().max(260.0);
    let h = 132.0_f32;
    let (rect, _) = ui.allocate_exact_size(Vec2::new(w, h), egui::Sense::hover());
    let p = ui.painter();

    p.rect(rect, CornerRadius::same(2), WELL_BG, Stroke::new(1.0_f32, HAIRLINE), egui::StrokeKind::Inside);

    // IRE graticule lines (0, 25, 50, 75, 100)
    for (idx, label) in [(0, "100"), (1, "75"), (2, "50"), (3, "25")] {
        let y = rect.top() + 18.0 + (h - 28.0) * (idx as f32 / 4.0);
        p.line_segment(
            [Pos2::new(rect.left() + 28.0, y), Pos2::new(rect.right() - 8.0, y)],
            Stroke::new(1.0_f32, Color32::from_rgb(30, 30, 36)),
        );
        p.text(
            Pos2::new(rect.left() + 6.0, y),
            egui::Align2::LEFT_CENTER,
            label,
            egui::FontId::monospace(8.5),
            Color32::from_rgb(92, 92, 100),
        );
    }

    let plot_left = rect.left() + 30.0;
    let plot_w = (w - 40.0).max(60.0);
    let bars = 60;
    let seg_w = plot_w / bars as f32;
    for i in 0..bars {
        let t = i as f32 / bars as f32;
        let base_wave = ((t * 14.0).sin() * 0.22 + (t * 6.0).cos() * 0.14 + 0.45).clamp(0.1, 0.92);
        let luma = (base_wave * grade.brightness * grade.contrast).clamp(0.08, 0.95);
        let ch = i % 3;
        let col = match ch {
            0 => Color32::from_rgba_unmultiplied(214, 72, 72, 165),
            1 => Color32::from_rgba_unmultiplied(68, 178, 112, 165),
            _ => Color32::from_rgba_unmultiplied(84, 134, 212, 185),
        };
        let x = plot_left + i as f32 * seg_w;
        let bar_h = luma * (h - 32.0);
        let top_y = rect.bottom() - 10.0 - bar_h;
        p.line_segment(
            [Pos2::new(x, rect.bottom() - 10.0), Pos2::new(x, top_y)],
            Stroke::new((seg_w * 0.62).max(1.5_f32), col),
        );
    }

    let header_rect = Rect::from_min_size(rect.left_top() + Vec2::new(8.0, 4.0), Vec2::new(140.0, 12.0));
    p.text(
        header_rect.left_center(),
        egui::Align2::LEFT_CENTER,
        "PARADE  RGB  IRE",
        egui::FontId::monospace(9.5),
        TEXT_SEC,
    );
}

pub fn show_color_page(ui: &mut egui::Ui, state: &AppState, selected_idx: usize, status: &mut String) {
    let project = state.get_project();
    let Some(clip) = project.clips.get(selected_idx).cloned() else {
        ui.label(RichText::new("Select a clip in Edit to grade.").color(TEXT_SEC).size(11.5));
        return;
    };

    ui.horizontal(|ui| {
        ui.label(
            RichText::new(format!("COLOR  ·  CLIP {:02}  —  {}", selected_idx + 1, clip.subtitle))
                .monospace()
                .size(11.5)
                .strong()
                .color(TEXT_PRI),
        );
    });
    ui.add_space(6.0);
    ui.separator();
    ui.add_space(8.0);

    // Compact LUT strip
    ui.horizontal_wrapped(|ui| {
        ui.spacing_mut().item_spacing.x = 4.0;
        ui.label(RichText::new("LUT").monospace().size(10.5).color(TEXT_SEC));
        ui.add_space(4.0);
        for &(name, b, c, s) in LUT_PRESETS {
            if ui
                .add(
                    egui::Button::new(RichText::new(name).size(11.0).color(TEXT_PRI))
                        .fill(CONTROL_BG)
                        .stroke(Stroke::new(1.0_f32, HAIRLINE))
                        .corner_radius(CornerRadius::same(2)),
                )
                .clicked()
            {
                let _ = state.apply_command(EditorCommand::SetClipGrade {
                    index: selected_idx,
                    grade: ColorGrade { brightness: b, contrast: c, saturation: s },
                });
                *status = format!("Applied LUT '{}' to clip {:02}", name, selected_idx + 1);
            }
        }
        if ui
            .add(
                egui::Button::new(RichText::new("RESET").monospace().size(10.5).color(TEXT_SEC))
                    .fill(PANEL_BG)
                    .stroke(Stroke::new(1.0_f32, HAIRLINE))
                    .corner_radius(CornerRadius::same(2)),
            )
            .clicked()
        {
            let _ = state.apply_command(EditorCommand::SetClipGrade {
                index: selected_idx,
                grade: ColorGrade::default(),
            });
            *status = format!("Reset grade on clip {:02}", selected_idx + 1);
        }
    });

    ui.add_space(12.0);

    // Primary Wheels panel
    egui::Frame::new()
        .fill(PANEL_BG)
        .stroke(Stroke::new(1.0_f32, HAIRLINE))
        .corner_radius(CornerRadius::same(2))
        .inner_margin(Margin::same(14))
        .show(ui, |ui| {
            ui.label(RichText::new("PRIMARIES — WHEELS").monospace().size(10.0).color(TEXT_SEC));
            ui.add_space(10.0);
            ui.columns(3, |cols| {
                draw_color_wheel(&mut cols[0], "LIFT  (BRIGHTNESS)", clip.grade.brightness, Color32::from_rgb(104, 148, 212));
                draw_color_wheel(&mut cols[1], "GAMMA  (CONTRAST)", clip.grade.contrast, Color32::from_rgb(218, 178, 72));
                draw_color_wheel(&mut cols[2], "GAIN  (SATURATION)", clip.grade.saturation, Color32::from_rgb(214, 92, 92));
            });

            ui.add_space(12.0);
            ui.separator();
            ui.add_space(10.0);

            let mut grade = clip.grade.clone();
            egui::Grid::new("color_sliders_grid")
                .num_columns(2)
                .spacing([14.0, 8.0])
                .show(ui, |ui| {
                    ui.label(RichText::new("LIFT").monospace().size(10.5).color(TEXT_SEC));
                    let b_ch = ui.add(egui::Slider::new(&mut grade.brightness, 0.5..=1.5)).changed();
                    ui.end_row();

                    ui.label(RichText::new("GAMMA").monospace().size(10.5).color(TEXT_SEC));
                    let c_ch = ui.add(egui::Slider::new(&mut grade.contrast, 0.6..=1.6)).changed();
                    ui.end_row();

                    ui.label(RichText::new("GAIN").monospace().size(10.5).color(TEXT_SEC));
                    let s_ch = ui.add(egui::Slider::new(&mut grade.saturation, 0.0..=1.8)).changed();
                    ui.end_row();

                    if b_ch || c_ch || s_ch {
                        let _ = state.apply_command(EditorCommand::SetClipGrade {
                            index: selected_idx,
                            grade: grade.clone(),
                        });
                    }
                });

            ui.add_space(10.0);
            if ui
                .add(
                    egui::Button::new(RichText::new("APPLY TO ALL CLIPS").monospace().size(10.5).color(Color32::WHITE))
                        .fill(ACCENT)
                        .stroke(Stroke::NONE)
                        .corner_radius(CornerRadius::same(2)),
                )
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
        });

    ui.add_space(12.0);
    draw_rgb_parade_scope(ui, &clip.grade);
}
