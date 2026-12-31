/** The few parts of the VS Code API the unit tests need. `savedFiles` holds what was written, `openPanels` the panels opened. */
export const savedFiles: string[] = [];
export const openPanels: Array<{ webview: { html: string } }> = [];

const channel = { appendLine() {}, append() {}, show() {}, clear() {}, dispose() {} };

export const window = {
  createOutputChannel: () => channel,
  createWebviewPanel: () => {
    const panel = {
      webview: { html: '', cspSource: '', asWebviewUri: (uri: unknown) => uri, onDidReceiveMessage() {}, postMessage() {} },
      onDidDispose() {}, onDidChangeViewState() {}, reveal() {}, dispose() {},
    };
    openPanels.push(panel);
    return panel;
  },
  showSaveDialog: async (options: { defaultUri: unknown }) => options.defaultUri,
};
export const workspace = {
  getConfiguration: () => ({ get: (_key: string, fallback: unknown) => fallback }),
  createFileSystemWatcher: () => ({ onDidChange() {}, onDidDelete() {}, onDidCreate() {}, dispose() {} }),
  fs: {
    writeFile: async (_uri: unknown, bytes: Uint8Array) => {
      savedFiles.push(new TextDecoder().decode(bytes));
    },
  },
};
export const languages = {
  createDiagnosticCollection: () => ({ set() {}, delete() {}, clear() {}, dispose() {} }),
};
export const Uri = {
  file: (fsPath: string) => ({ fsPath }),
  joinPath: (base: { fsPath: string }, ...parts: string[]) => ({ fsPath: [base.fsPath, ...parts].join('/') }),
};
export const ViewColumn = { One: 1, Two: 2 };
export class RelativePattern {
  constructor(public base: unknown, public pattern: string) {}
}
export const DiagnosticSeverity = { Error: 0, Warning: 1, Information: 2, Hint: 3 };
export const ProgressLocation = { Notification: 15 };
