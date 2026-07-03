using System;
using System.ComponentModel.Design;
using System.IO;
using EnvDTE;
using EnvDTE80;
using Microsoft.VisualStudio.ComponentModelHost;
using Microsoft.VisualStudio.Editor;
using Microsoft.VisualStudio.Shell;
using Microsoft.VisualStudio.Text;
using Microsoft.VisualStudio.Text.Editor;
using Microsoft.VisualStudio.TextManager.Interop;
using Task = System.Threading.Tasks.Task;

namespace CopyWithLineNumber
{
    internal sealed class CopyWithLineNumberCommand
    {
        public const int CommandId = 0x0100;

        public static readonly Guid CommandSet = new Guid("d4bca02d-a755-4593-8677-3755166de44d");

        private readonly AsyncPackage package;
        private readonly OleMenuCommand menuItem;

        private CopyWithLineNumberCommand(AsyncPackage package, OleMenuCommandService commandService)
        {
            this.package = package ?? throw new ArgumentNullException(nameof(package));
            if (commandService == null)
            {
                throw new ArgumentNullException(nameof(commandService));
            }

            var menuCommandId = new CommandID(CommandSet, CommandId);
            menuItem = new OleMenuCommand(Execute, menuCommandId);
            menuItem.BeforeQueryStatus += OnBeforeQueryStatus;
            commandService.AddCommand(menuItem);
        }

        public static CopyWithLineNumberCommand Instance { get; private set; }

        public static async Task InitializeAsync(AsyncPackage package)
        {
            await ThreadHelper.JoinableTaskFactory.SwitchToMainThreadAsync(package.DisposalToken);
            var commandService = await package.GetServiceAsync(typeof(IMenuCommandService)) as OleMenuCommandService;
            Instance = new CopyWithLineNumberCommand(package, commandService);
        }

        private void OnBeforeQueryStatus(object sender, EventArgs e)
        {
            ThreadHelper.ThrowIfNotOnUIThread();

            menuItem.Visible = true;
            menuItem.Enabled = true;
        }

        private void Execute(object sender, EventArgs e)
        {
            ThreadHelper.ThrowIfNotOnUIThread();

            if (!TryGetLineReference(out var lineReference, out var errorMessage))
            {
                ShowInfo(errorMessage ?? "Unable to build a line reference for the current document.");
                return;
            }

            try
            {
                System.Windows.Forms.Clipboard.SetText(lineReference);
            }
            catch (Exception ex)
            {
                ShowInfo($"Failed to copy to clipboard: {ex.Message}");
            }
        }

        private bool TryGetLineReference(out string lineReference, out string errorMessage)
        {
            ThreadHelper.ThrowIfNotOnUIThread();

            lineReference = null;
            errorMessage = null;

            var documentPath = GetActiveDocumentPath();
            if (string.IsNullOrWhiteSpace(documentPath) || !Path.IsPathRooted(documentPath))
            {
                errorMessage = "The current document does not have a physical absolute path yet.";
                return false;
            }

            var textView = GetActiveTextView();
            if (textView == null)
            {
                errorMessage = "No active text editor view is available.";
                return false;
            }

            var snapshot = textView.TextSnapshot;
            if (snapshot == null)
            {
                errorMessage = "The active editor snapshot is unavailable.";
                return false;
            }

            if (textView.Selection.IsEmpty)
            {
                var caretLine = snapshot.GetLineNumberFromPosition(textView.Caret.Position.BufferPosition.Position) + 1;
                lineReference = $"{documentPath}:{caretLine}";
                return true;
            }

            var start = textView.Selection.Start.Position.Position;
            var end = textView.Selection.End.Position.Position;
            if (end < start)
            {
                var tmp = start;
                start = end;
                end = tmp;
            }

            var startLine = snapshot.GetLineNumberFromPosition(start) + 1;
            var endLine = GetSelectionEndLineNumber(snapshot, start, end) + 1;

            lineReference = startLine >= endLine
                ? $"{documentPath}:{startLine}"
                : $"{documentPath}:{startLine}-{endLine}";
            return true;
        }

        private int GetSelectionEndLineNumber(ITextSnapshot snapshot, int start, int end)
        {
            if (snapshot.Length == 0)
            {
                return 0;
            }

            var effectiveEnd = Math.Min(end, snapshot.Length);
            if (effectiveEnd > start)
            {
                var endLine = snapshot.GetLineFromPosition(Math.Min(effectiveEnd, snapshot.Length - 1));
                if (effectiveEnd == endLine.Start.Position && effectiveEnd > 0)
                {
                    effectiveEnd--;
                }
            }

            effectiveEnd = Math.Max(0, Math.Min(effectiveEnd, snapshot.Length - 1));
            return snapshot.GetLineNumberFromPosition(effectiveEnd);
        }

        private string GetActiveDocumentPath()
        {
            ThreadHelper.ThrowIfNotOnUIThread();

            var dte = package.GetServiceAsync(typeof(DTE)).ConfigureAwait(true).GetAwaiter().GetResult() as DTE2;
            var document = dte?.ActiveDocument;
            return document?.FullName;
        }

        private IWpfTextView GetActiveTextView()
        {
            ThreadHelper.ThrowIfNotOnUIThread();

            var textManager = package.GetServiceAsync(typeof(SVsTextManager)).ConfigureAwait(true).GetAwaiter().GetResult() as IVsTextManager;
            if (textManager == null)
            {
                return null;
            }

            textManager.GetActiveView(fMustHaveFocus: 1, pBuffer: null, ppView: out var activeView);
            if (activeView == null)
            {
                return null;
            }

            var componentModel = package.GetServiceAsync(typeof(SComponentModel)).ConfigureAwait(true).GetAwaiter().GetResult() as IComponentModel;
            var editorAdaptersFactory = componentModel?.GetService<IVsEditorAdaptersFactoryService>();
            var textView = editorAdaptersFactory?.GetWpfTextView(activeView);
            return textView;
        }

        private void ShowInfo(string message)
        {
            ThreadHelper.ThrowIfNotOnUIThread();
            System.Windows.Forms.MessageBox.Show(
                message,
                "Copy with Line Number",
                System.Windows.Forms.MessageBoxButtons.OK,
                System.Windows.Forms.MessageBoxIcon.Information);
        }
    }
}
