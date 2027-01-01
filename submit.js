const copyButton = document.querySelector('[data-copy-agent-prompt]');
const promptText = document.querySelector('#agent-prompt');
const copyStatus = document.querySelector('[data-agent-prompt-status]');

if (navigator.clipboard?.writeText) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    copyStatus.textContent = '';
    try {
      await navigator.clipboard.writeText(promptText.textContent.trim());
      copyStatus.textContent = '已复制提示词';
    } catch {
      copyStatus.textContent = '复制失败，请选中提示词手动复制。';
    }
  });
}
