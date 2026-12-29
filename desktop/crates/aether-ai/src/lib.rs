use aether_core::{Clip, ClipKind, ColorGrade, EditorCommand, Motion, Project, Transition};

fn detect_location(text: &str) -> Option<(&'static str, [f64; 2])> {
    let lower = text.to_lowercase();
    let places: &[(&str, &str, [f64; 2])] = &[
        ("paris", "Paris, France", [2.35, 48.86]),
        ("florence", "Florence, Italy", [11.25, 43.77]),
        ("rome", "Rome, Italy", [12.5, 41.9]),
        ("berlin", "Berlin, Germany", [13.4, 52.52]),
        ("london", "London, UK", [-0.12, 51.51]),
        ("moscow", "Moscow, Russia", [37.62, 55.75]),
        ("new york", "New York, USA", [-74.0, 40.71]),
        ("washington", "Washington, USA", [-77.04, 38.9]),
        ("tokyo", "Tokyo, Japan", [139.69, 35.69]),
        ("delhi", "New Delhi, India", [77.21, 28.61]),
        ("cairo", "Cairo, Egypt", [31.24, 30.04]),
        ("alexandria", "Alexandria, Egypt", [29.92, 31.2]),
    ];
    for &(needle, label, coords) in places {
        if lower.contains(needle) {
            return Some((label, coords));
        }
    }
    None
}

fn extract_subtitle(sentence: &str) -> String {
    for token in sentence.split_whitespace() {
        let digits: String = token.chars().filter(|c| c.is_ascii_digit()).collect();
        if digits.len() == 4 {
            return digits;
        }
    }
    sentence
        .split_whitespace()
        .take(3)
        .map(|w| w.trim_matches(|c: char| !c.is_alphanumeric()))
        .filter(|w| !w.is_empty())
        .collect::<Vec<_>>()
        .join(" ")
        .to_uppercase()
}

fn parse_first_number(lower: &str) -> Option<f64> {
    for tok in lower.split_whitespace() {
        let cleaned = tok.trim_end_matches(|c: char| !c.is_ascii_digit() && c != '.');
        if let Ok(n) = cleaned.parse::<f64>() {
            return Some(n);
        }
    }
    None
}

fn parse_shot_index(lower: &str, len: usize, default_idx: usize) -> usize {
    let tokens: Vec<&str> = lower.split_whitespace().collect();
    for (i, tok) in tokens.iter().enumerate() {
        if (*tok == "shot" || *tok == "clip") && i + 1 < tokens.len() {
            let num_str = tokens[i + 1].trim_matches(|c: char| !c.is_ascii_digit());
            if let Ok(one_based) = num_str.parse::<usize>() {
                if one_based >= 1 && len > 0 {
                    return (one_based - 1).min(len - 1);
                }
            }
        }
    }
    default_idx.min(len.saturating_sub(1))
}

/// Deterministic zero-key storyboard planner converting a script into a timed Project.
pub fn plan_project_from_script(title: &str, style: &str, script: &str) -> Project {
    let sentences: Vec<String> = script
        .replace('\n', " ")
        .split(|c| c == '.' || c == '!' || c == '?')
        .map(|s| s.trim().to_string())
        .filter(|s| s.len() > 8)
        .collect();

    let motions = [
        Motion::ZoomIn,
        Motion::PanLeft,
        Motion::PanRight,
        Motion::ZoomOut,
    ];

    let mut clips = Vec::new();
    for (idx, text) in sentences.iter().enumerate() {
        let wc = text.split_whitespace().count();
        let dur = ((wc as f64 / 2.6).max(3.0) * 10.0).round() / 10.0;
        let loc = detect_location(text);

        let kind = if loc.is_some() && (idx == 0 || style == "map-wars") {
            ClipKind::Map
        } else if idx == sentences.len() / 2 && wc <= 12 {
            ClipKind::TitleCard
        } else {
            ClipKind::Photo
        };

        let credit = match kind {
            ClipKind::Map => "Aether Cartography",
            ClipKind::TitleCard => "Aether Typography",
            _ => "Wikimedia Commons (Pending Fetch)",
        };

        clips.push(Clip {
            id: format!("shot_{}", idx + 1),
            start: 0.0,
            end: dur,
            kind,
            text: text.clone(),
            subtitle: extract_subtitle(text),
            query: text
                .split_whitespace()
                .filter(|w| w.len() > 3)
                .take(4)
                .collect::<Vec<_>>()
                .join(" "),
            media_path: None,
            credit: credit.to_string(),
            motion: motions[idx % motions.len()].clone(),
            transition: Transition::Fade,
            grade: ColorGrade::default(),
            location: loc.map(|(l, _)| l.to_string()),
            coords: loc.map(|(_, c)| c),
        });
    }

    let mut project = Project {
        title: title.to_string(),
        style: style.to_string(),
        width: 1920,
        height: 1080,
        fps: 30,
        voiceover_path: None,
        clips,
        markers: Vec::new(),
    };
    project.retime();
    project
}

/// Parses a natural-language edit prompt into typed `EditorCommand` actions.
pub fn parse_commands(prompt: &str, project: &Project, selected_idx: usize) -> Vec<EditorCommand> {
    let lower = prompt.to_lowercase();
    let len = project.clips.len();
    let idx = parse_shot_index(&lower, len, selected_idx);
    let mut cmds = Vec::new();

    if lower.contains("fade") && (lower.contains("all") || lower.contains("every")) {
        cmds.push(EditorCommand::SetTransitionAll {
            transition: Transition::Fade,
        });
    } else if lower.contains("cut") && (lower.contains("all") || lower.contains("every")) {
        cmds.push(EditorCommand::SetTransitionAll {
            transition: Transition::Cut,
        });
    }

    if (lower.contains("all") || lower.contains("every"))
        && (lower.contains("sec") || lower.contains("second") || lower.contains("s "))
    {
        if let Some(d) = parse_first_number(&lower) {
            cmds.push(EditorCommand::SetDurationAll { duration: d });
        }
    } else if lower.contains("fast") {
        cmds.push(EditorCommand::SetDurationAll { duration: 3.0 });
    } else if lower.contains("slow") {
        cmds.push(EditorCommand::SetDurationAll { duration: 6.0 });
    }

    if lower.contains("split") {
        cmds.push(EditorCommand::SplitClip { index: idx });
    }
    if lower.contains("delete") || lower.contains("remove") {
        cmds.push(EditorCommand::DeleteClip { index: idx });
    }
    if lower.contains("move") && (lower.contains("start") || lower.contains("first")) {
        cmds.push(EditorCommand::MoveClip { from: idx, to: 0 });
    } else if lower.contains("move") && (lower.contains("end") || lower.contains("last")) {
        if len > 0 {
            cmds.push(EditorCommand::MoveClip {
                from: idx,
                to: len - 1,
            });
        }
    }

    if lower.contains("zoom out") {
        cmds.push(EditorCommand::SetClipMotion {
            index: idx,
            motion: Motion::ZoomOut,
        });
    } else if lower.contains("zoom in") {
        cmds.push(EditorCommand::SetClipMotion {
            index: idx,
            motion: Motion::ZoomIn,
        });
    } else if lower.contains("pan left") {
        cmds.push(EditorCommand::SetClipMotion {
            index: idx,
            motion: Motion::PanLeft,
        });
    } else if lower.contains("pan right") {
        cmds.push(EditorCommand::SetClipMotion {
            index: idx,
            motion: Motion::PanRight,
        });
    }

    if lower.contains("black and white") || lower.contains("monochrome") || lower.contains("b&w") {
        cmds.push(EditorCommand::SetClipGrade {
            index: idx,
            grade: ColorGrade {
                brightness: 0.96,
                contrast: 1.24,
                saturation: 0.0,
            },
        });
    } else if lower.contains("brighter") {
        cmds.push(EditorCommand::SetClipGrade {
            index: idx,
            grade: ColorGrade {
                brightness: 1.18,
                contrast: 1.04,
                saturation: 1.05,
            },
        });
    }

    if lower.contains("marker") {
        let time = project.clips.get(idx).map(|c| c.start).unwrap_or(0.0);
        cmds.push(EditorCommand::AddMarker {
            time,
            label: prompt.trim().to_string(),
        });
    }

    cmds
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plans_script_into_timed_clips() {
        let script = "In 1911 the Louvre in Paris was closed. Two years later a letter arrived in Florence.";
        let proj = plan_project_from_script("Demo", "true-crime", script);
        assert_eq!(proj.clips.len(), 2);
        assert_eq!(proj.clips[0].kind, ClipKind::Map);
        assert_eq!(proj.clips[0].subtitle, "1911");
    }

    #[test]
    fn parses_natural_language_commands() {
        let proj = Project::demo();
        let cmds = parse_commands("split shot 1 and make it black and white", &proj, 0);
        assert_eq!(cmds.len(), 2);
        assert!(matches!(cmds[0], EditorCommand::SplitClip { index: 0 }));
        assert!(matches!(cmds[1], EditorCommand::SetClipGrade { index: 0, .. }));
    }
}
