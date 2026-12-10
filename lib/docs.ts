import type { Doc } from "./types";

/**
 * Seeded documentation set: the docs for "Lumen Notes", a fictional
 * note-taking app. 10 short docs, one coherent topic, so the demo works
 * with zero configuration. Add your own docs in `docs/` as Markdown
 * (see README: "Adding your own docs").
 */
export const SEEDED_DOCS: Doc[] = [
  {
    id: "getting-started",
    title: "Getting started with Lumen Notes",
    slug: "getting-started",
    category: "Basics",
    content: `Lumen Notes is a fast, offline-first note-taking app for people who think in outlines. Install it from the App Store, Google Play, or as a desktop app for macOS and Windows. Create your first note with the New Note button or the keyboard shortcut Cmd+N on macOS and Ctrl+N on Windows. Notes are stored locally on your device first, then synced to your other devices when you are online. You do not need an account to start taking notes, but signing in enables sync, sharing, and backup. Your first workspace comes with three example notes so you can see outlines, tags, and search in action before you write anything of your own.`,
  },
  {
    id: "keyboard-shortcuts",
    title: "Keyboard shortcuts",
    slug: "keyboard-shortcuts",
    category: "Basics",
    content: `Lumen Notes is built to be used without touching the mouse. Press Cmd+N or Ctrl+N to create a new note, Cmd+K or Ctrl+K to open the command palette, and Cmd+F or Ctrl+F to search all notes. Inside a note, Tab indents a line and Shift+Tab outdents it, while Cmd+Enter or Ctrl+Enter toggles a checkbox on the current line. Press Cmd+Shift+L or Ctrl+Shift+L to toggle the sidebar, and Cmd+Option+N or Ctrl+Alt+N to create a quick note that opens in a floating window. Every shortcut can be remapped in Settings, under Keyboard. Shortcuts work offline and are the same on macOS, Windows, and Linux, except that Cmd is replaced by Ctrl on Windows and Linux.`,
  },
  {
    id: "sync-and-offline",
    title: "Sync and offline mode",
    slug: "sync-and-offline",
    category: "Sync",
    content: `Lumen Notes is offline-first: every note lives on your device, and sync is a background job, not a requirement. When you edit a note offline, the change is queued and uploaded the next time you have a connection. Sync uses end-to-end encryption, so notes are encrypted on your device before they leave it, and only you hold the key. If two devices edit the same note at the same time, Lumen merges the changes line by line; if the same line was edited on both devices, both versions are kept and the conflict is flagged in the note so you can pick the winner. You can see the sync status of any note in the sidebar: a green dot means synced, a yellow dot means changes are waiting to upload, and a red dot means sync failed and you should check your connection or storage. Sync is free for up to three devices on the free plan.`,
  },
  {
    id: "pricing",
    title: "Pricing and plans",
    slug: "pricing",
    category: "Account",
    content: `Lumen Notes has three plans. The Free plan costs nothing and includes unlimited local notes, sync across up to three devices, and 100 MB of attachment storage. The Pro plan costs $8 per month, or $80 per year when billed annually, and adds unlimited devices, 10 GB of attachment storage, version history for 90 days, and priority support. The Team plan costs $12 per user per month and adds shared workspaces, admin controls, SSO, and unlimited version history. Students and teachers get Pro free for one year with a valid school email address. You can upgrade or cancel at any time from Settings, under Billing; cancelling keeps Pro until the end of the current billing period, and your notes are never deleted when a plan ends.`,
  },
  {
    id: "sharing-and-collaboration",
    title: "Sharing and collaboration",
    slug: "sharing-and-collaboration",
    category: "Collaboration",
    content: `Share any note or workspace from the Share button in the top right. You can invite people by email and choose whether they can view or edit. People you share with need a free Lumen account to open the note, and they see changes live as you type. Shared notes show a small avatar for each person currently viewing them, and you can leave comments on any line by selecting the text and pressing Cmd+Shift+M or Ctrl+Shift+M. Workspaces are shared spaces for a whole team: everyone in the workspace sees the same notes, and admins can set who can create, edit, or delete. You can stop sharing at any time, and people you remove immediately lose access. Public links are also available: anyone with the link can view the note, but they cannot edit it, and you can disable the link whenever you like.`,
  },
  {
    id: "search",
    title: "Search",
    slug: "search",
    category: "Basics",
    content: `Search in Lumen Notes covers titles, body text, tags, and attachment filenames. Press Cmd+F or Ctrl+F, or click the search box, and type at least two characters to see results as you type. Results are ranked by relevance: exact title matches come first, then body matches, then tag matches. You can narrow a search with filters: type tag:work to search only notes tagged work, or use after:2026-01-01 to find notes edited after a date. Search works fully offline because the index lives on your device, and it searches your encrypted synced notes without sending your query to a server. Saved searches let you keep a query in the sidebar; click one to run it again at any time.`,
  },
  {
    id: "tags-and-organization",
    title: "Tags and organization",
    slug: "tags-and-organization",
    category: "Basics",
    content: `Organize notes with tags, notebooks, and links. Add a tag by typing # followed by a word anywhere in a note, or from the tag picker in the sidebar. Tags can be nested with a slash, so #work/meeting groups meetings under work, and clicking a tag in the sidebar shows every note with that tag. Notebooks are folders for notes: drag a note into a notebook, or create a notebook from the sidebar with the plus button. Link notes together by typing [[ and the title of another note; clicking the link jumps to that note, and the linked note shows a backlink at the bottom so you can see what points to it. You can also pin important notes to the top of the sidebar, and archive notes you no longer need without deleting them.`,
  },
  {
    id: "version-history",
    title: "Version history and recovery",
    slug: "version-history",
    category: "Sync",
    content: `Lumen Notes keeps a version history of every note so you can undo mistakes. On Pro, history goes back 90 days; on Team it is unlimited; on Free, the last 10 versions are kept. Open History from the note menu to see a list of saved versions with their date and time, click one to preview it, and press Restore to bring it back as the current version. Restoring never deletes anything: the version you replace becomes a new entry in the history, so you can always go back again. Deleted notes go to the Trash, where they stay for 30 days before they are permanently removed; you can restore a note from the Trash at any time during those 30 days. If sync ever produces a conflict, the losing version is saved as a separate note labelled conflict so nothing is ever silently overwritten.`,
  },
  {
    id: "attachments",
    title: "Attachments and images",
    slug: "attachments",
    category: "Basics",
    content: `Attach files to any note by dragging them in or using the paperclip button. Lumen supports images, PDFs, audio clips, and any other file up to 50 MB on Pro and Team, and 10 MB on Free. Images are shown inline and can be resized by dragging a corner; click an image to view it full screen. PDFs open in a built-in viewer, and the text inside PDFs is searchable just like note text. Attachments count against your plan's storage limit: 100 MB on Free and 10 GB on Pro. You can see how much storage you have used in Settings, under Storage, and delete large attachments from there. Attachments are encrypted and synced exactly like note text, so they are available offline once they have downloaded.`,
  },
  {
    id: "privacy-and-security",
    title: "Privacy and security",
    slug: "privacy-and-security",
    category: "Account",
    content: `Privacy is the point of Lumen Notes. Notes are end-to-end encrypted, which means they are encrypted on your device with a key only you hold, and nobody at Lumen can read them — not even to provide support. Your encryption key is derived from your password, so if you forget your password and lose your recovery key, your notes cannot be recovered. Two-factor authentication is available in Settings, under Security, and works with any authenticator app. Lumen never sells your data, never shows ads, and does not train AI models on your notes. You can export all of your notes at any time, in Markdown or HTML, from Settings, under Data, and you can delete your account and all of its data from the same page.`,
  },
];
