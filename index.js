require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');
const fs = require('fs');
const path = require('path');

const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT;
const LOCATION   = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';

if (!PROJECT_ID) {
  console.error('\n[ERROR] GOOGLE_CLOUD_PROJECT not set in .env\n');
  process.exit(1);
}

const ai = new GoogleGenAI({
  vertexai: true,
  project: PROJECT_ID,
  location: LOCATION,
});

// ─────────────────────────────────────────────
//  ANALYSIS PROMPT — motion graphics focused
// ─────────────────────────────────────────────
const MOTION_GRAPHICS_PROMPT = `
You are a senior motion graphics director and technical analyst.
Analyze this video with extreme precision and return a structured report
that a developer will use to recreate this video using Remotion (React-based
video framework) + Three.js + GSAP.

Return your analysis in this exact format:

## OVERVIEW
- Duration: [total seconds]
- Aspect ratio: [e.g. 16:9]
- Overall style: [e.g. cinematic, corporate, energetic, minimal]
- Color palette: [list 5–8 hex-like colors or descriptions]
- Mood/tone: [e.g. premium, futuristic, warm, bold]

## SCENE BREAKDOWN
For each scene, provide:
### Scene [N] — [00:00–00:00] — [scene name]
- Background: [describe color, gradient, or visual]
- Main visual element: [what is the hero of this scene]
- 3D elements: [yes/no — describe if yes]
- Text/typography: [font style, weight, color, animation behavior]
- Motion: [describe every moving element — direction, speed, easing]
- Transitions in/out: [how the scene enters and exits]
- Special effects: [particles, glows, flares, grain, blurs, etc.]
- Camera movement: [static, pan, zoom, orbit, etc.]
- Audio cue: [music beat, sfx, voiceover if any]

## TYPOGRAPHY
- Font styles used: [serif/sans/mono, weights, sizes]
- Text animation techniques: [fade, slide, blur reveal, letter stagger, etc.]
- Color usage for text: [primary, accent, gradient]

## VISUAL EFFECTS TECHNIQUES
List every visual effect used and how to recreate it in code:
- [Effect name]: [description + Remotion/CSS/Three.js recreation approach]

## COLOR & LIGHTING
- Dominant background colors: [list]
- Accent/neon colors: [list]
- Lighting setup: [describe if 3D scene]
- Gradient styles: [radial/linear, directions, colors]

## ANIMATION TIMING
- Overall pacing: [slow/medium/fast]
- Easing style: [ease-in-out, spring, overshoot, cinematic]
- Average scene duration: [seconds]
- Transition duration: [seconds]

## AUDIO ANALYSIS
- Music style: [genre, tempo, mood]
- Voiceover: [yes/no — tone, gender, pace]
- Sound effects: [list types heard]
- Music sync points: [moments where animation matches beat]

## REMOTION RECREATION NOTES
Specific technical implementation guidance:
- Recommended composition size: [e.g. 1920x1080]
- Frame rate: [e.g. 30fps]
- Key interpolate() calls needed: [list the main animation values]
- Three.js usage: [what 3D elements need Three.js]
- GSAP usage: [what benefits from GSAP timelines]
- Particle system: [yes/no — describe density, color, behavior]
- Suggested scene file names: [Scene1_Intro.tsx, etc.]

## QUALITY ASSESSMENT
- Production level: [1–10]
- Standout techniques: [top 3 things that make this video impressive]
- What to replicate first: [prioritized list for developer]
`;

// ─────────────────────────────────────────────
//  MAIN ANALYSIS FUNCTION
// ─────────────────────────────────────────────
async function analyzeVideo(input) {
  let videoPart;
  const isUrl = input.startsWith('http');

  if (isUrl) {
    console.log(`[analyzing] URL: ${input}`);
    videoPart = {
      fileData: {
        fileUri: input,
        mimeType: 'video/mp4',
      },
    };
  } else if (fs.existsSync(input)) {
    console.log(`[analyzing] Local file: ${path.basename(input)}`);
    const fileBuffer = fs.readFileSync(input);
    videoPart = {
      inlineData: {
        data: fileBuffer.toString('base64'),
        mimeType: 'video/mp4',
      },
    };
  } else {
    throw new Error(`Input not recognized: "${input}"\nProvide a YouTube URL or a valid local file path.`);
  }

  console.log('[thinking]  Gemini is analyzing the video...\n');

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts: [videoPart, { text: MOTION_GRAPHICS_PROMPT }],
      },
    ],
    config: {
      temperature: 0.3,
      maxOutputTokens: 8192,
    },
  });

  return response.text;
}

// ─────────────────────────────────────────────
//  SAVE REPORT
// ─────────────────────────────────────────────
function saveReport(input, report) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const slug = input
    .replace(/https?:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)/, 'yt-')
    .replace(/[^a-zA-Z0-9-]/g, '-')
    .slice(0, 40);
  const filename = `report_${slug}_${timestamp}.md`;

  if (!fs.existsSync('./reports')) fs.mkdirSync('./reports');
  fs.writeFileSync(`./reports/${filename}`, report, 'utf8');
  return filename;
}

// ─────────────────────────────────────────────
//  CLI ENTRY
// ─────────────────────────────────────────────
async function main() {
  const input = process.argv[2];

  if (!input) {
    console.log(`
╔══════════════════════════════════════════════╗
║         VIDEO INTEL — by BuildTrust Tech     ║
║     Gemini-powered motion graphics analyzer  ║
╚══════════════════════════════════════════════╝

Usage:
  node index.js <youtube-url>
  node index.js <local-file.mp4>

Examples:
  node index.js https://www.youtube.com/watch?v=f63piAO9k1Y
  node index.js C:/Users/danie/Downloads/reference.mp4
`);
    process.exit(0);
  }

  console.log(`
╔══════════════════════════════════════════════╗
║         VIDEO INTEL — BuildTrust Tech        ║
╚══════════════════════════════════════════════╝
`);

  try {
    const report = await analyzeVideo(input);
    const filename = saveReport(input, report);

    console.log('═'.repeat(60));
    console.log(report);
    console.log('═'.repeat(60));
    console.log(`\n[saved] Report saved to: reports/${filename}\n`);
  } catch (err) {
    console.error(`\n[ERROR] ${err.message}\n`);
    process.exit(1);
  }
}

main();
