/**
 * Side-effect-only entry point: importing each app module runs its
 * `registerAppComponent(...)` call (core/appRegistry), populating the
 * registry before the first render. Imported once from main.jsx.
 *
 * Adding a new app = add its import here. No window manager or desktop
 * changes required (high_level_architecture.md §3.3).
 */

import './Explorer/Explorer.jsx'
import './PdfViewer/PdfViewer.jsx'
import './Calculator/Calculator.jsx'
import './Snake/Snake.jsx'
import './Tetris/Tetris.jsx'
import './RecycleBin/RecycleBin.jsx'
