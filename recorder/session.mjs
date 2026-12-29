// A clean, private code-server for recordings: own user-data dir (scratch), auth none, localhost only, no welcome page,
// no trust prompt, Dark Modern, big font, and a plain terminal ("shopping-list $ ", no user name or path in the prompt;
// npm runs offline, so "npm install" only checks the packages that are already there).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync, spawn} from 'node:child_process';
import {sleep} from './lib.mjs';

export const SETTINGS = {
  'workbench.colorTheme': 'Default Dark Modern',
  'workbench.startupEditor': 'none',
  'workbench.tips.enabled': false,
  'workbench.enableExperiments': false,
  'workbench.layoutControl.enabled': false,
  'workbench.editor.enablePreview': false,
  'workbench.secondarySideBar.defaultVisibility': 'hidden',
  'window.title': '${activeEditorShort} — ${rootName}',
  'window.commandCenter': false,
  'window.menuBarVisibility': 'compact',
  'editor.fontSize': 20,
  'editor.lineHeight': 1.5,
  'editor.fontFamily': "Menlo, Monaco, 'Courier New', monospace",
  'editor.minimap.enabled': false,
  'breadcrumbs.enabled': false,
  'editor.quickSuggestions': {other: false, comments: false, strings: false},
  'editor.suggestOnTriggerCharacters': false,
  'editor.parameterHints.enabled': false,
  'editor.hover.enabled': 'off',
  'editor.autoClosingBrackets': 'never',
  'editor.autoClosingQuotes': 'never',
  'editor.autoClosingTags': false,
  'editor.autoSurround': 'never',
  'editor.autoIndent': 'keep', // Enter keeps the line's indent and nothing more: typeFile types the rest, so the file is exact
  'editor.tabSize': 2,
  'editor.insertSpaces': true,
  'editor.detectIndentation': false,
  'editor.useTabStops': true, // Backspace in the indent removes one level (2 spaces)
  'editor.trimAutoWhitespace': true,
  'editor.acceptSuggestionOnEnter': 'off',
  'editor.acceptSuggestionOnCommitCharacter': false,
  'editor.wordBasedSuggestions': 'off',
  'editor.inlineSuggest.enabled': false,
  'editor.linkedEditing': false,
  'editor.formatOnPaste': false,
  'editor.snippetSuggestions': 'none',
  'editor.tabCompletion': 'off',
  'emmet.showExpandedAbbreviation': 'never',
  'typescript.autoClosingTags': false, // the TypeScript extension closes JSX tags on its own, apart from editor.autoClosingTags
  'javascript.autoClosingTags': false,
  'html.autoClosingTags': false,
  'typescript.suggestionActions.enabled': false, // no hint dots under code
  'javascript.suggestionActions.enabled': false,
  'typescript.validate.enable': false, // no red squiggles while a line is half typed
  'javascript.validate.enable': false,
  'typescript.suggest.enabled': false,
  'javascript.suggest.enabled': false,
  'editor.formatOnSave': false,
  'editor.formatOnType': false,
  'editor.lightbulb.enabled': 'off',
  'editor.inlayHints.enabled': 'off',
  'editor.stickyScroll.enabled': false,
  'editor.renderLineHighlight': 'all',
  'editor.cursorBlinking': 'solid',
  'editor.occurrencesHighlight': 'off',
  'editor.selectionHighlight': false,
  'editor.links': false,
  'editor.codeLens': false,
  'editor.wordWrap': 'on',
  'editor.scrollBeyondLastLine': false,
  'editor.smoothScrolling': false,
  'editor.glyphMargin': false,
  'editor.folding': false,
  'editor.dragAndDrop': false,
  'files.autoSave': 'off',
  'explorer.compactFolders': false,
  'files.exclude': {node_modules: true, '.oxlintrc.json': true, '.gitignore': true},
  'security.workspace.trust.enabled': false,
  'telemetry.telemetryLevel': 'off',
  'update.mode': 'none',
  'extensions.autoUpdate': false,
  'extensions.autoCheckUpdates': false,
  'extensions.ignoreRecommendations': true,
  'git.enabled': false,
  'scm.diffDecorations': 'none',
  'chat.commandCenter.enabled': false,
  'chat.disableAIFeatures': true,
  'problems.decorations.enabled': false,
  'terminal.integrated.profiles.osx': {
    clean: {
      path: '/bin/bash',
      args: ['--noprofile', '--norc'],
      env: {
        PS1: 'shopping-list $ ',
        BASH_SILENCE_DEPRECATION_WARNING: '1',
        npm_config_offline: 'true',
        npm_config_audit: 'false',
        npm_config_fund: 'false',
        npm_config_update_notifier: 'false',
      },
    },
  },
  'terminal.integrated.defaultProfile.osx': 'clean',
  'terminal.integrated.shellIntegration.enabled': false,
  'terminal.integrated.enablePersistentSessions': false,
  'terminal.integrated.tabs.enabled': false,
  'terminal.integrated.fontSize': 16,
  'remote.autoForwardPorts': false,
  'remote.restoreForwardedPorts': false,
  'workbench.panel.showLabels': true,
  'terminal.integrated.fontFamily': 'Menlo',
  'terminal.integrated.cursorBlinking': false,
  'terminal.integrated.gpuAcceleration': 'off',
};

export async function startCodeServer({dir, ws, port = 18443, log = console.log}) {
  const udd = path.join(dir, 'udd');
  fs.rmSync(udd, {recursive: true, force: true});
  fs.mkdirSync(path.join(udd, 'User'), {recursive: true});
  fs.writeFileSync(path.join(udd, 'User', 'settings.json'), JSON.stringify(SETTINGS, null, 1));
  fs.writeFileSync(path.join(dir, 'cs-config.yaml'), 'auth: none\n');
  const out = fs.openSync(path.join(dir, 'cs.log'), 'w');
  const p = spawn('/opt/homebrew/bin/code-server', ['--config', path.join(dir, 'cs-config.yaml'), '--bind-addr', `127.0.0.1:${port}`,
    '--auth', 'none', '--user-data-dir', udd, '--extensions-dir', path.join(dir, 'ext'), '--disable-telemetry', '--disable-update-check',
    '--disable-workspace-trust', '--disable-getting-started-override', ws], {stdio: ['ignore', out, out], cwd: ws});
  fs.writeFileSync(path.join(dir, 'cs.pid'), String(p.pid));
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`http://127.0.0.1:${port}/healthz`)).ok) { log(`code-server up on ${port} (pid ${p.pid})`); return p; } } catch {}
    await sleep(500);
  }
  throw new Error('code-server did not start');
}

// A fresh copy of the starter project as "shopping-list" (neutral name). Without nodeModules there is no node_modules
// folder, so the "npm install" typed on screen installs from the npm cache (offline). With nodeModules, a clone of that
// folder (never a link: npm install replaces a link and prints its full path on screen).
export function freshWorkspace({src, ws, nodeModules}) {
  fs.rmSync(ws, {recursive: true, force: true});
  fs.cpSync(src, ws, {recursive: true, filter: (s) => !s.includes('node_modules')});
  if (nodeModules) execFileSync('cp', ['-cR', nodeModules, path.join(ws, 'node_modules')]); // APFS clone
}

export async function portUp(port) {
  try { await fetch(`http://localhost:${port}/`); return true; } catch { return false; }
}
