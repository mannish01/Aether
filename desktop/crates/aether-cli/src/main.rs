use aether_ai::{parse_commands, plan_project_from_script};
use aether_audio::{extract_waveform_peaks, generate_ambient_bed};
use aether_core::{EditorCommand, EditorHistory, Project};
use aether_media::build_credits_text;
use aether_render::{build_srt, render_project_mp4};
use anyhow::{bail, Context, Result};
use std::env;
use std::fs;
use std::path::Path;

fn print_usage() {
    println!("aether-cli — Rust Documentary Engine (Phases 1–5)");
    println!();
    println!("Commands:");
    println!("  init <project.json>                       Create a demo project manifest");
    println!("  plan <script.txt> <out.json> [style]      Plan storyboard from script text");
    println!("  ai <project.json> \"<prompt>\" [shot_idx]   Apply natural-language edit command");
    println!("  pacing <project.json> <seconds>           Set all clip durations & save");
    println!("  score <out.wav> <seconds>                 Synthesize ambient documentary score");
    println!("  waveform <audio> [bars]                   Print normalized waveform peaks");
    println!("  credits <project.json>                    Print formatted media credits");
    println!("  srt <project.json> <out.srt>              Export SRT captions");
    println!("  render <project.json> <out.mp4>           Render project to 1080p MP4 via FFmpeg");
}

fn load_project(path: &str) -> Result<Project> {
    let raw = fs::read_to_string(path).with_context(|| format!("failed to read {}", path))?;
    let project: Project = serde_json::from_str(&raw).context("invalid project JSON")?;
    Ok(project)
}

fn save_project(path: &str, project: &Project) -> Result<()> {
    let json = serde_json::to_string_pretty(project)?;
    fs::write(path, json).with_context(|| format!("failed to write {}", path))?;
    Ok(())
}

fn main() -> Result<()> {
    let args: Vec<String> = env::args().collect();
    if args.len() < 2 {
        print_usage();
        return Ok(());
    }

    match args[1].as_str() {
        "init" => {
            let out = args.get(2).map(|s| s.as_str()).unwrap_or("demo.aether.json");
            let project = Project::demo();
            save_project(out, &project)?;
            println!(
                "Created {} ({} clips, {:.1}s)",
                out,
                project.clips.len(),
                project.total_duration()
            );
        }
        "plan" => {
            let script_path = args.get(2).context("usage: aether-cli plan <script.txt> <out.json> [style]")?;
            let out = args.get(3).map(|s| s.as_str()).unwrap_or("planned.aether.json");
            let style = args.get(4).map(|s| s.as_str()).unwrap_or("true-crime");
            let script = fs::read_to_string(script_path)?;
            let project = plan_project_from_script("Aether Documentary", style, &script);
            save_project(out, &project)?;
            println!("Planned {} ({} clips, {:.1}s)", out, project.clips.len(), project.total_duration());
        }
        "ai" => {
            let proj_path = args.get(2).context("usage: aether-cli ai <project.json> \"<prompt>\" [shot_idx]")?;
            let prompt = args.get(3).context("missing prompt")?;
            let shot_idx: usize = args.get(4).and_then(|s| s.parse().ok()).unwrap_or(0);
            let mut history = EditorHistory::new(load_project(proj_path)?);
            let cmds = parse_commands(prompt, &history.project, shot_idx);
            if cmds.is_empty() {
                println!("No matching edit command found for '{}'", prompt);
                return Ok(());
            }
            let count = cmds.len();
            for cmd in cmds {
                history.apply(cmd)?;
            }
            save_project(proj_path, &history.project)?;
            println!(
                "Applied {} AI edit(s) to {} ({} clips, {:.1}s)",
                count,
                proj_path,
                history.project.clips.len(),
                history.project.total_duration()
            );
        }
        "pacing" => {
            let proj_path = args.get(2).context("usage: aether-cli pacing <project.json> <seconds>")?;
            let dur: f64 = args.get(3).context("missing seconds")?.parse()?;
            let mut history = EditorHistory::new(load_project(proj_path)?);
            history.apply(EditorCommand::SetDurationAll { duration: dur })?;
            save_project(proj_path, &history.project)?;
            println!("Retimed {} to {:.1}s total", proj_path, history.project.total_duration());
        }
        "score" => {
            let out = args.get(2).context("usage: aether-cli score <out.wav> <seconds>")?;
            let dur: f64 = args.get(3).context("missing seconds")?.parse()?;
            generate_ambient_bed(Path::new(out), dur)?;
            println!("Synthesized ambient score {} ({:.1}s)", out, dur);
        }
        "waveform" => {
            let audio = args.get(2).context("usage: aether-cli waveform <audio> [bars]")?;
            let bars: usize = args.get(3).and_then(|s| s.parse().ok()).unwrap_or(24);
            let peaks = extract_waveform_peaks(Path::new(audio), bars)?;
            println!("{}", serde_json::to_string(&peaks)?);
        }
        "credits" => {
            let proj_path = args.get(2).context("usage: aether-cli credits <project.json>")?;
            let project = load_project(proj_path)?;
            println!("{}", build_credits_text(&project));
        }
        "srt" => {
            let proj_path = args.get(2).context("usage: aether-cli srt <project.json> <out.srt>")?;
            let out_path = args.get(3).map(|s| s.as_str()).unwrap_or("captions.srt");
            let project = load_project(proj_path)?;
            fs::write(out_path, build_srt(&project))?;
            println!("Exported {}", out_path);
        }
        "render" => {
            let proj_path = args.get(2).context("usage: aether-cli render <project.json> <out.mp4>")?;
            let out_path = args.get(3).map(|s| s.as_str()).unwrap_or("out.mp4");
            let project = load_project(proj_path)?;
            println!(
                "Rendering '{}' ({}x{} @ {}fps)...",
                project.title, project.width, project.height, project.fps
            );
            render_project_mp4(&project, Path::new(out_path))?;
            println!("Rendered {}", out_path);
        }
        other => bail!("unknown command '{}'. Run without args for help.", other),
    }

    Ok(())
}
