export type AspectRatio = "16:9" | "4:3" | "1:1";

export type LayerKind = "canvas" | "text" | "image" | "shape" | "video";
export type ShapeType = "square" | "triangle" | "circle" | "octagon" | "hexagon";
export type MotionBeatSide = "start" | "finish";
export type MotionEasing = "linear" | "ease-out" | "ease-in-out" | "ease-in";

export interface LayerMotionOverride {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
  opacity?: number;
  fontSize?: number;
  lineHeight?: number;
  letterSpacing?: number;
  distort?: number;
}

export interface MotionBeat {
  id: string;
  durationSec: number;
  easing: MotionEasing;
  start: Record<string, LayerMotionOverride>;
  finish: Record<string, LayerMotionOverride>;
}

export interface Layer {
  id: string;
  groupId?: string;
  kind: LayerKind;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  fill?: string;
  content?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  textAlign?: "left" | "center" | "right" | "justify";
  lineHeight?: number;
  letterSpacing?: number;
  backgroundFill?: string;
  backgroundOpacity?: number;
  backgroundRadius?: number;
  opacity?: number;
  borderColor?: string;
  borderWidth?: number;
  cornerRadius?: number;
  distort?: number;
  shadowColor?: string;
  shadowOpacity?: number;
  shadowX?: number;
  shadowY?: number;
  shadowBlur?: number;
  glowColor?: string;
  glowOpacity?: number;
  glowBlur?: number;
  blur?: number;
  pixelate?: number;
  noise?: number;
  shapeType?: ShapeType;
  src?: string;
  imageFit?: "fit" | "fill" | "stretch";
  imagePositionX?: number;
  imagePositionY?: number;
}

export interface ProjectNote {
  id: string;
  pageId: string;
  author: string;
  createdAt: string;
  body: string;
}

export interface PocketPage {
  id: string;
  name: string;
  aspect: AspectRatio;
  durationSec: number;
  background: string;
  visible?: boolean;
  layers: Layer[];
  motionBeats?: MotionBeat[];
}

export interface ProjectSection {
  id: string;
  name: string;
  pageIds: string[];
}

export interface Collaborator {
  id: string;
  name: string;
}

export interface PocketProject {
  id: string;
  name: string;
  updatedAt: string;
  collaborators: Collaborator[];
  sections: ProjectSection[];
  pages: PocketPage[];
  notes: ProjectNote[];
}

export interface Asset {
  id: string;
  name: string;
  size: string;
  type: "image" | "video" | "font" | "pocket";
  source: string;
}

export interface TemplateItem {
  id: string;
  name: string;
  category: string;
  preview: string;
  defaultAspect: AspectRatio;
}

export const sampleProjects: PocketProject[] = [
  {
    id: "project-product",
    name: "Pocket Launch Deck",
    updatedAt: "2 hours ago",
    collaborators: [
      { id: "user-a", name: "Maya" },
      { id: "user-b", name: "Rin" }
    ],
    sections: [
      {
        id: "sec-1",
        name: "Story",
        pageIds: ["page-title", "page-product", "page-features"]
      },
      {
        id: "sec-2",
        name: "Appendix",
        pageIds: ["page-next", "page-notes"]
      }
    ],
    pages: [
      {
        id: "page-title",
        name: "Cover",
        aspect: "16:9",
        durationSec: 8,
        background: "#f7fafc",
        layers: [
          {
            id: "layer-cover-title",
            kind: "text",
            name: "Title",
            x: 10,
            y: 14,
            width: 60,
            height: 12,
            rotation: 0,
            visible: true,
            locked: false,
            zIndex: 1,
            content: "PocketSized Launch"
          }
        ]
      },
      {
        id: "page-product",
        name: "Problem / Value",
        aspect: "16:9",
        durationSec: 10,
        background: "#ffffff",
        layers: [
          {
            id: "layer-hero-copy",
            kind: "text",
            name: "Hero copy",
            x: 8,
            y: 15,
            width: 54,
            height: 18,
            rotation: 0,
            visible: true,
            locked: false,
            zIndex: 1,
            content: "A fast way to build polished design narratives."
          },
          {
            id: "layer-hero-image",
            kind: "image",
            name: "Screenshot",
            x: 58,
            y: 16,
            width: 34,
            height: 32,
            rotation: 0,
            visible: true,
            locked: false,
            zIndex: 2,
            src: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=60"
          }
        ]
      },
      {
        id: "page-features",
        name: "Feature Highlights",
        aspect: "16:9",
        durationSec: 9,
        background: "#f8fafc",
        layers: [
          {
            id: "layer-bullets",
            kind: "text",
            name: "Bullets",
            x: 12,
            y: 22,
            width: 50,
            height: 26,
            rotation: 0,
            visible: true,
            locked: false,
            zIndex: 1,
            content: "\u2022 Lightweight `.pocket` format\n\u2022 Familiar structure\n\u2022 Fast export options"
          }
        ]
      },
      {
        id: "page-next",
        name: "Next Steps",
        aspect: "16:9",
        durationSec: 7,
        background: "#ffffff",
        layers: []
      },
      {
        id: "page-notes",
        name: "Speaker Notes",
        aspect: "16:9",
        durationSec: 7,
        background: "#ffffff",
        layers: []
      }
    ],
    notes: [
      {
        id: "note-product-1",
        pageId: "page-title",
        author: "Maya",
        createdAt: "Today, 10:12 AM",
        body: "Keep first slide punchy. Product logo and one clear promise."
      },
      {
        id: "note-product-2",
        pageId: "page-product",
        author: "Rin",
        createdAt: "Yesterday, 5:01 PM",
        body: "Could use a stronger line on the screenshot description."
      }
    ]
  },
  {
    id: "project-training",
    name: "Team Onboarding",
    updatedAt: "Yesterday",
    collaborators: [{ id: "user-c", name: "Sam" }],
    sections: [
      { id: "sec-tr", name: "Overview", pageIds: ["tpage1", "tpage2"] }
    ],
    pages: [
      {
        id: "tpage1",
        name: "Welcome",
        aspect: "4:3",
        durationSec: 8,
        background: "#f5fbff",
        layers: [
          {
            id: "t1title",
            kind: "text",
            name: "Welcome title",
            x: 9,
            y: 20,
            width: 70,
            height: 10,
            rotation: 0,
            visible: true,
            locked: false,
            zIndex: 1,
            content: "Welcome to your new workflow"
          }
        ]
      },
      {
        id: "tpage2",
        name: "Checklist",
        aspect: "4:3",
        durationSec: 9,
        background: "#ffffff",
        layers: []
      }
    ],
    notes: [
      {
        id: "note-training-1",
        pageId: "tpage1",
        author: "Sam",
        createdAt: "Monday, 9:13 AM",
        body: "Welcome slide should include a short agenda line."
      }
    ]
  }
];

export const localAssets: Asset[] = [
  {
    id: "asset-1",
    name: "hero-1.jpg",
    size: "1.2 MB",
    type: "image",
    source: "Local Images"
  },
  {
    id: "asset-2",
    name: "demo-video.mov",
    size: "32 MB",
    type: "video",
    source: "Local Drive"
  },
  {
    id: "asset-3",
    name: "Inter var.woff2",
    size: "480 KB",
    type: "font",
    source: "Google Fonts cache"
  }
];

export const templateLibrary: TemplateItem[] = [
  {
    id: "tmpl-product",
    name: "Product Launch",
    category: "Business",
    preview: "#A3D5FF",
    defaultAspect: "16:9"
  },
  {
    id: "tmpl-training",
    name: "Team Onboarding",
    category: "Education",
    preview: "#D2E8D7",
    defaultAspect: "4:3"
  },
  {
    id: "tmpl-tutorial",
    name: "Tutorial Guide",
    category: "Creator",
    preview: "#F7D9A6",
    defaultAspect: "16:9"
  },
  {
    id: "tmpl-story",
    name: "Storyboard",
    category: "Pitch",
    preview: "#F6C4DD",
    defaultAspect: "16:9"
  }
];
