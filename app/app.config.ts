export default defineAppConfig({
  site: {
    name: "Velclaw IDE",
    title: "Velclaw IDE",
    description:
      "Velclaw's AI development workspace for connected projects, agents, code, and infrastructure.",
    tagline: "Velclaw ecosystem",
    author: "Velclaw",
    repo: "https://github.com/Velclaw/IDE",
    ogImage: "/og.png",
    twitter: "@velclaw",
  },
  ecosystem: {
    core: "https://github.com/Velclaw/VELCLAW",
    kubeops: "https://github.com/Velclaw/nextjs-enterprise-boilerplate",
    docs: "https://docs.velclaw.ai",
  },
  ui: {
    colors: {
      primary: "violet",
      neutral: "neutral",
    },
    button: {
      slots: {
        base: "rounded-none active:translate-y-px transition-transform duration-200",
      },
      defaultVariants: {
        size: "sm",
      },
    },
  },
});