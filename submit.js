const copyButton = document.querySelector('[data-copy-agent-prompt]');
const promptText = document.querySelector('#agent-prompt');
const copyStatus = document.querySelector('[data-agent-prompt-status]');

if (copyButton && promptText && copyStatus && navigator.clipboard?.writeText) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    const isZh = (document.documentElement.lang || 'zh').startsWith('zh');
    copyStatus.textContent = '';
    copyStatus.dataset.state = '';
    try {
      await navigator.clipboard.writeText(promptText.textContent.trim());
      copyStatus.textContent = isZh ? '已复制提示词' : 'Prompt copied';
      copyStatus.dataset.state = 'success';
    } catch {
      copyStatus.textContent = isZh ? '复制失败，请选中提示词手动复制。' : 'Copy failed. Select the prompt and copy it manually.';
      copyStatus.dataset.state = 'error';
    }
  });
}
