use eframe::egui::{self, Color32, CornerRadius, Painter, Pos2, Rect, Response, Sense, Stroke, Vec2};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Icon {
    // Transport
    FirstFrame,
    StepBack,
    Play,
    Pause,
    StepForward,
    LastFrame,
    Loop,
    MarkIn,
    MarkOut,
    // Tools
    Select,
    Razor,
    Split,
    Magnet,
    Marker,
    Trash,
    Undo,
    Redo,
    Save,
    ZoomOut,
    ZoomIn,
    Fit,
    Guides,
    Aspect,
    // Track headers
    Lock,
    Unlock,
    Eye,
    EyeOff,
    Volume,
    Mute,
    // Resolve pages
    PageEdit,
    PageColor,
    PageFairlight,
    PageAi,
    PageDeliver,
}

/// Draw a crisp geometric vector icon (DaVinci Resolve line/fill style, zero emojis).
pub fn paint_icon(p: &Painter, rect: Rect, icon: Icon, color: Color32) {
    let c = rect.center();
    let s = rect.size().min_elem() * 0.36; // half-extent inside button padding
    let st = Stroke::new(1.3_f32, color);
    let thin = Stroke::new(1.0_f32, color);

    match icon {
        Icon::FirstFrame => {
            p.line_segment([Pos2::new(c.x - s * 0.75, c.y - s * 0.8), Pos2::new(c.x - s * 0.75, c.y + s * 0.8)], st);
            p.add(egui::Shape::convex_polygon(
                vec![Pos2::new(c.x + s * 0.75, c.y - s * 0.8), Pos2::new(c.x + s * 0.75, c.y + s * 0.8), Pos2::new(c.x - s * 0.45, c.y)],
                color,
                Stroke::NONE,
            ));
        }
        Icon::StepBack => {
            p.line_segment([Pos2::new(c.x - s * 0.25, c.y - s * 0.75), Pos2::new(c.x - s * 0.25, c.y + s * 0.75)], st);
            p.add(egui::Shape::convex_polygon(
                vec![Pos2::new(c.x + s * 0.7, c.y - s * 0.7), Pos2::new(c.x + s * 0.7, c.y + s * 0.7), Pos2::new(c.x - s * 0.15, c.y)],
                color,
                Stroke::NONE,
            ));
        }
        Icon::Play => {
            p.add(egui::Shape::convex_polygon(
                vec![Pos2::new(c.x - s * 0.55, c.y - s * 0.85), Pos2::new(c.x - s * 0.55, c.y + s * 0.85), Pos2::new(c.x + s * 0.85, c.y)],
                color,
                Stroke::NONE,
            ));
        }
        Icon::Pause => {
            p.rect_filled(Rect::from_center_size(c - Vec2::new(s * 0.42, 0.0), Vec2::new(s * 0.46, s * 1.65)), CornerRadius::ZERO, color);
            p.rect_filled(Rect::from_center_size(c + Vec2::new(s * 0.42, 0.0), Vec2::new(s * 0.46, s * 1.65)), CornerRadius::ZERO, color);
        }
        Icon::StepForward => {
            p.line_segment([Pos2::new(c.x + s * 0.25, c.y - s * 0.75), Pos2::new(c.x + s * 0.25, c.y + s * 0.75)], st);
            p.add(egui::Shape::convex_polygon(
                vec![Pos2::new(c.x - s * 0.7, c.y - s * 0.7), Pos2::new(c.x - s * 0.7, c.y + s * 0.7), Pos2::new(c.x + s * 0.15, c.y)],
                color,
                Stroke::NONE,
            ));
        }
        Icon::LastFrame => {
            p.line_segment([Pos2::new(c.x + s * 0.75, c.y - s * 0.8), Pos2::new(c.x + s * 0.75, c.y + s * 0.8)], st);
            p.add(egui::Shape::convex_polygon(
                vec![Pos2::new(c.x - s * 0.75, c.y - s * 0.8), Pos2::new(c.x - s * 0.75, c.y + s * 0.8), Pos2::new(c.x + s * 0.45, c.y)],
                color,
                Stroke::NONE,
            ));
        }
        Icon::Loop => {
            let r = Rect::from_center_size(c, Vec2::new(s * 1.65, s * 1.05));
            p.line_segment([r.left_top() + Vec2::new(s * 0.2, 0.0), r.right_top()], st);
            p.line_segment([r.right_top(), r.right_bottom() - Vec2::new(0.0, s * 0.2)], st);
            p.line_segment([r.right_bottom() - Vec2::new(s * 0.2, 0.0), r.left_bottom()], st);
            p.line_segment([r.left_bottom(), r.left_top() + Vec2::new(0.0, s * 0.2)], st);
            p.add(egui::Shape::convex_polygon(
                vec![r.right_top() + Vec2::new(-s * 0.35, -s * 0.28), r.right_top() + Vec2::new(-s * 0.35, s * 0.28), r.right_top() + Vec2::new(s * 0.15, 0.0)],
                color,
                Stroke::NONE,
            ));
        }
        Icon::MarkIn => {
            p.line_segment([Pos2::new(c.x - s * 0.2, c.y - s * 0.85), Pos2::new(c.x + s * 0.35, c.y - s * 0.85)], st);
            p.line_segment([Pos2::new(c.x - s * 0.2, c.y - s * 0.85), Pos2::new(c.x - s * 0.2, c.y + s * 0.85)], st);
            p.line_segment([Pos2::new(c.x - s * 0.2, c.y + s * 0.85), Pos2::new(c.x + s * 0.35, c.y + s * 0.85)], st);
        }
        Icon::MarkOut => {
            p.line_segment([Pos2::new(c.x + s * 0.2, c.y - s * 0.85), Pos2::new(c.x - s * 0.35, c.y - s * 0.85)], st);
            p.line_segment([Pos2::new(c.x + s * 0.2, c.y - s * 0.85), Pos2::new(c.x + s * 0.2, c.y + s * 0.85)], st);
            p.line_segment([Pos2::new(c.x + s * 0.2, c.y + s * 0.85), Pos2::new(c.x - s * 0.35, c.y + s * 0.85)], st);
        }
        Icon::Select => {
            p.add(egui::Shape::convex_polygon(
                vec![
                    Pos2::new(c.x - s * 0.55, c.y - s * 0.9),
                    Pos2::new(c.x - s * 0.55, c.y + s * 0.75),
                    Pos2::new(c.x - s * 0.1, c.y + s * 0.35),
                    Pos2::new(c.x + s * 0.65, c.y + s * 0.25),
                ],
                color,
                Stroke::NONE,
            ));
        }
        Icon::Razor => {
            let b = Rect::from_center_size(c, Vec2::new(s * 1.65, s * 0.95));
            p.rect_stroke(b, CornerRadius::same(1), st, egui::StrokeKind::Inside);
            p.line_segment([Pos2::new(b.left() + s * 0.3, c.y), Pos2::new(b.right() - s * 0.3, c.y)], thin);
            p.circle_stroke(c, s * 0.2, thin);
        }
        Icon::Split => {
            p.line_segment([Pos2::new(c.x - s * 0.6, c.y - s * 0.7), Pos2::new(c.x + s * 0.6, c.y + s * 0.7)], st);
            p.line_segment([Pos2::new(c.x + s * 0.6, c.y - s * 0.7), Pos2::new(c.x - s * 0.6, c.y + s * 0.7)], st);
            p.line_segment([Pos2::new(c.x, c.y - s * 0.95), Pos2::new(c.x, c.y + s * 0.95)], thin);
        }
        Icon::Magnet => {
            p.line_segment([Pos2::new(c.x - s * 0.55, c.y - s * 0.65), Pos2::new(c.x - s * 0.55, c.y + s * 0.25)], st);
            p.line_segment([Pos2::new(c.x + s * 0.55, c.y - s * 0.65), Pos2::new(c.x + s * 0.55, c.y + s * 0.25)], st);
            p.line_segment([Pos2::new(c.x - s * 0.55, c.y + s * 0.25), Pos2::new(c.x, c.y + s * 0.78)], st);
            p.line_segment([Pos2::new(c.x + s * 0.55, c.y + s * 0.25), Pos2::new(c.x, c.y + s * 0.78)], st);
            p.line_segment([Pos2::new(c.x - s * 0.75, c.y - s * 0.65), Pos2::new(c.x - s * 0.35, c.y - s * 0.65)], Stroke::new(2.0_f32, color));
            p.line_segment([Pos2::new(c.x + s * 0.35, c.y - s * 0.65), Pos2::new(c.x + s * 0.75, c.y - s * 0.65)], Stroke::new(2.0_f32, color));
        }
        Icon::Marker => {
            p.add(egui::Shape::convex_polygon(
                vec![
                    Pos2::new(c.x - s * 0.5, c.y - s * 0.8),
                    Pos2::new(c.x + s * 0.5, c.y - s * 0.8),
                    Pos2::new(c.x + s * 0.5, c.y + s * 0.1),
                    Pos2::new(c.x, c.y + s * 0.85),
                    Pos2::new(c.x - s * 0.5, c.y + s * 0.1),
                ],
                color,
                Stroke::NONE,
            ));
        }
        Icon::Trash => {
            p.line_segment([Pos2::new(c.x - s * 0.7, c.y - s * 0.55), Pos2::new(c.x + s * 0.7, c.y - s * 0.55)], st);
            p.line_segment([Pos2::new(c.x - s * 0.3, c.y - s * 0.82), Pos2::new(c.x + s * 0.3, c.y - s * 0.82)], thin);
            p.rect_stroke(Rect::from_min_max(Pos2::new(c.x - s * 0.52, c.y - s * 0.45), Pos2::new(c.x + s * 0.52, c.y + s * 0.82)), CornerRadius::same(1), st, egui::StrokeKind::Inside);
            p.line_segment([Pos2::new(c.x - s * 0.18, c.y - s * 0.15), Pos2::new(c.x - s * 0.18, c.y + s * 0.55)], thin);
            p.line_segment([Pos2::new(c.x + s * 0.18, c.y - s * 0.15), Pos2::new(c.x + s * 0.18, c.y + s * 0.55)], thin);
        }
        Icon::Undo => {
            p.line_segment([Pos2::new(c.x - s * 0.65, c.y - s * 0.1), Pos2::new(c.x + s * 0.45, c.y - s * 0.1)], st);
            p.line_segment([Pos2::new(c.x + s * 0.45, c.y - s * 0.1), Pos2::new(c.x + s * 0.45, c.y + s * 0.55)], st);
            p.add(egui::Shape::convex_polygon(
                vec![Pos2::new(c.x - s * 0.85, c.y - s * 0.1), Pos2::new(c.x - s * 0.25, c.y - s * 0.6), Pos2::new(c.x - s * 0.25, c.y + s * 0.4)],
                color,
                Stroke::NONE,
            ));
        }
        Icon::Redo => {
            p.line_segment([Pos2::new(c.x + s * 0.65, c.y - s * 0.1), Pos2::new(c.x - s * 0.45, c.y - s * 0.1)], st);
            p.line_segment([Pos2::new(c.x - s * 0.45, c.y - s * 0.1), Pos2::new(c.x - s * 0.45, c.y + s * 0.55)], st);
            p.add(egui::Shape::convex_polygon(
                vec![Pos2::new(c.x + s * 0.85, c.y - s * 0.1), Pos2::new(c.x + s * 0.25, c.y - s * 0.6), Pos2::new(c.x + s * 0.25, c.y + s * 0.4)],
                color,
                Stroke::NONE,
            ));
        }
        Icon::Save => {
            let b = Rect::from_center_size(c, Vec2::splat(s * 1.65));
            p.rect_stroke(b, CornerRadius::same(1), st, egui::StrokeKind::Inside);
            p.rect_filled(Rect::from_min_size(b.left_top() + Vec2::new(s * 0.3, 0.0), Vec2::new(s * 0.9, s * 0.55)), CornerRadius::ZERO, color);
            p.rect_stroke(Rect::from_min_size(b.left_bottom() + Vec2::new(s * 0.35, -s * 0.7), Vec2::new(s * 0.95, s * 0.65)), CornerRadius::ZERO, thin, egui::StrokeKind::Inside);
        }
        Icon::ZoomOut => {
            p.line_segment([Pos2::new(c.x - s * 0.65, c.y), Pos2::new(c.x + s * 0.65, c.y)], st);
        }
        Icon::ZoomIn => {
            p.line_segment([Pos2::new(c.x - s * 0.65, c.y), Pos2::new(c.x + s * 0.65, c.y)], st);
            p.line_segment([Pos2::new(c.x, c.y - s * 0.65), Pos2::new(c.x, c.y + s * 0.65)], st);
        }
        Icon::Fit => {
            let b = Rect::from_center_size(c, Vec2::new(s * 1.7, s * 1.3));
            p.rect_stroke(b, CornerRadius::same(1), thin, egui::StrokeKind::Inside);
            p.line_segment([Pos2::new(b.left() + s * 0.25, c.y), Pos2::new(b.right() - s * 0.25, c.y)], st);
        }
        Icon::Guides => {
            let b = Rect::from_center_size(c, Vec2::splat(s * 1.55));
            p.rect_stroke(b, CornerRadius::ZERO, thin, egui::StrokeKind::Inside);
            p.line_segment([Pos2::new(c.x - s * 0.26, b.top()), Pos2::new(c.x - s * 0.26, b.bottom())], thin);
            p.line_segment([Pos2::new(c.x + s * 0.26, b.top()), Pos2::new(c.x + s * 0.26, b.bottom())], thin);
            p.line_segment([Pos2::new(b.left(), c.y - s * 0.26), Pos2::new(b.right(), c.y - s * 0.26)], thin);
            p.line_segment([Pos2::new(b.left(), c.y + s * 0.26), Pos2::new(b.right(), c.y + s * 0.26)], thin);
        }
        Icon::Aspect => {
            let b = Rect::from_center_size(c, Vec2::new(s * 1.05, s * 1.65));
            p.rect_stroke(b, CornerRadius::same(1), st, egui::StrokeKind::Inside);
        }
        Icon::Lock | Icon::Unlock => {
            let body = Rect::from_min_max(Pos2::new(c.x - s * 0.58, c.y - s * 0.05), Pos2::new(c.x + s * 0.58, c.y + s * 0.8));
            p.rect_filled(body, CornerRadius::same(1), color);
            let offset = if icon == Icon::Unlock { s * 0.22 } else { 0.0 };
            p.line_segment([Pos2::new(c.x - s * 0.34, c.y - s * 0.05), Pos2::new(c.x - s * 0.34, c.y - s * 0.65 - offset)], st);
            p.line_segment([Pos2::new(c.x - s * 0.34, c.y - s * 0.65 - offset), Pos2::new(c.x + s * 0.34, c.y - s * 0.65 - offset)], st);
            if icon == Icon::Lock {
                p.line_segment([Pos2::new(c.x + s * 0.34, c.y - s * 0.65), Pos2::new(c.x + s * 0.34, c.y - s * 0.05)], st);
            }
        }
        Icon::Eye | Icon::EyeOff => {
            p.circle_stroke(c, s * 0.65, thin);
            p.circle_filled(c, s * 0.28, color);
            if icon == Icon::EyeOff {
                p.line_segment([Pos2::new(c.x - s * 0.8, c.y + s * 0.7), Pos2::new(c.x + s * 0.8, c.y - s * 0.7)], st);
            }
        }
        Icon::Volume | Icon::Mute => {
            p.add(egui::Shape::convex_polygon(
                vec![
                    Pos2::new(c.x - s * 0.7, c.y - s * 0.3),
                    Pos2::new(c.x - s * 0.25, c.y - s * 0.3),
                    Pos2::new(c.x + s * 0.2, c.y - s * 0.75),
                    Pos2::new(c.x + s * 0.2, c.y + s * 0.75),
                    Pos2::new(c.x - s * 0.25, c.y + s * 0.3),
                    Pos2::new(c.x - s * 0.7, c.y + s * 0.3),
                ],
                color,
                Stroke::NONE,
            ));
            if icon == Icon::Mute {
                p.line_segment([Pos2::new(c.x + s * 0.42, c.y - s * 0.35), Pos2::new(c.x + s * 0.85, c.y + s * 0.35)], st);
                p.line_segment([Pos2::new(c.x + s * 0.85, c.y - s * 0.35), Pos2::new(c.x + s * 0.42, c.y + s * 0.35)], st);
            } else {
                p.line_segment([Pos2::new(c.x + s * 0.5, c.y - s * 0.35), Pos2::new(c.x + s * 0.65, c.y)], thin);
                p.line_segment([Pos2::new(c.x + s * 0.65, c.y), Pos2::new(c.x + s * 0.5, c.y + s * 0.35)], thin);
            }
        }
        Icon::PageEdit => {
            p.rect_filled(Rect::from_min_size(Pos2::new(c.x - s * 0.9, c.y - s * 0.62), Vec2::new(s * 1.15, s * 0.42)), CornerRadius::ZERO, color);
            p.rect_filled(Rect::from_min_size(Pos2::new(c.x - s * 0.35, c.y - s * 0.08), Vec2::new(s * 1.25, s * 0.42)), CornerRadius::ZERO, color);
            p.rect_filled(Rect::from_min_size(Pos2::new(c.x - s * 0.9, c.y + s * 0.46), Vec2::new(s * 1.6, s * 0.32)), CornerRadius::ZERO, color);
        }
        Icon::PageColor => {
            // Iconic DaVinci Resolve 3-circle color wheel glyph
            p.circle_stroke(Pos2::new(c.x, c.y - s * 0.35), s * 0.46, st);
            p.circle_stroke(Pos2::new(c.x - s * 0.38, c.y + s * 0.28), s * 0.46, st);
            p.circle_stroke(Pos2::new(c.x + s * 0.38, c.y + s * 0.28), s * 0.46, st);
        }
        Icon::PageFairlight => {
            for (dx, fy) in [(-0.55, -0.2), (0.0, 0.28), (0.55, -0.45)] {
                let x = c.x + s * dx;
                p.line_segment([Pos2::new(x, c.y - s * 0.8), Pos2::new(x, c.y + s * 0.8)], thin);
                p.rect_filled(Rect::from_center_size(Pos2::new(x, c.y + s * fy), Vec2::new(s * 0.42, s * 0.3)), CornerRadius::ZERO, color);
            }
        }
        Icon::PageAi => {
            p.add(egui::Shape::convex_polygon(
                vec![
                    Pos2::new(c.x, c.y - s * 0.9),
                    Pos2::new(c.x + s * 0.28, c.y - s * 0.28),
                    Pos2::new(c.x + s * 0.9, c.y),
                    Pos2::new(c.x + s * 0.28, c.y + s * 0.28),
                    Pos2::new(c.x, c.y + s * 0.9),
                    Pos2::new(c.x - s * 0.28, c.y + s * 0.28),
                    Pos2::new(c.x - s * 0.9, c.y),
                    Pos2::new(c.x - s * 0.28, c.y - s * 0.28),
                ],
                color,
                Stroke::NONE,
            ));
        }
        Icon::PageDeliver => {
            p.line_segment([Pos2::new(c.x, c.y + s * 0.3), Pos2::new(c.x, c.y - s * 0.8)], st);
            p.add(egui::Shape::convex_polygon(
                vec![Pos2::new(c.x - s * 0.5, c.y - s * 0.2), Pos2::new(c.x + s * 0.5, c.y - s * 0.2), Pos2::new(c.x, c.y - s * 0.85)],
                color,
                Stroke::NONE,
            ));
            p.line_segment([Pos2::new(c.x - s * 0.72, c.y + s * 0.45), Pos2::new(c.x - s * 0.72, c.y + s * 0.78)], st);
            p.line_segment([Pos2::new(c.x - s * 0.72, c.y + s * 0.78), Pos2::new(c.x + s * 0.72, c.y + s * 0.78)], st);
            p.line_segment([Pos2::new(c.x + s * 0.72, c.y + s * 0.78), Pos2::new(c.x + s * 0.72, c.y + s * 0.45)], st);
        }
    }
}

/// Compact DaVinci Resolve icon-only button with hover background, active tint, and tooltip.
pub fn icon_button(
    ui: &mut egui::Ui,
    icon: Icon,
    size: Vec2,
    active: bool,
    active_bg: Color32,
    tooltip: &str,
) -> Response {
    let (rect, resp) = ui.allocate_exact_size(size, Sense::click());
    let bg = if active {
        active_bg
    } else if resp.is_pointer_button_down_on() {
        Color32::from_rgb(56, 56, 64)
    } else if resp.hovered() {
        Color32::from_rgb(44, 44, 50)
    } else {
        Color32::from_rgb(32, 32, 36)
    };
    let fg = if active {
        Color32::WHITE
    } else if resp.hovered() {
        Color32::from_rgb(236, 236, 240)
    } else {
        Color32::from_rgb(178, 178, 188)
    };
    let border = if active {
        Color32::from_rgb(235, 92, 52)
    } else {
        Color32::from_rgb(46, 46, 52)
    };

    ui.painter().rect(rect, CornerRadius::same(2), bg, Stroke::new(1.0_f32, border), egui::StrokeKind::Inside);
    paint_icon(ui.painter(), rect, icon, fg);
    resp.on_hover_text(tooltip)
}
