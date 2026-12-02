/**
 * Main Responsibility: Legacy path for the embed check, kept for tabs still
 * running a widget.js from before the rename to /api/widget/installed. Same
 * handler, nothing else; see that route for the why.
 */
export { OPTIONS, POST } from "../installed/route";
