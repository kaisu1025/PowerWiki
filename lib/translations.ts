const messages: Record<string, string> = {
  Search: '搜索文档', 'Open Search': '搜索文档', 'Close Search': '关闭搜索',
  'No results found': '没有找到相关文档', 'On this page': '本页目录',
  'No Headings': '本页暂无目录', 'Table of Contents': '本页目录',
  'Last updated on': '更新于', 'Next Page': '下一篇', 'Previous Page': '上一篇',
  'Toggle Theme': '切换明暗主题', Light: '浅色', Dark: '深色', System: '跟随系统',
  'Open Sidebar': '打开导航', 'Close Sidebar': '关闭导航', 'Collapse Sidebar': '收起导航',
  'Toggle Menu': '展开或收起菜单',
  'Copy Text': '复制代码', 'Copied Text': '已复制',
  'Copy Anchor Link': '复制章节链接', 'Copied Anchor Link': '章节链接已复制',
  'Copy Markdown': '复制 Markdown', 'Copied Markdown': '已复制 Markdown',
  Open: '打开', 'View as Markdown': '查看 Markdown', Options: '选项', Theme: '主题',
  'Open in GitHub': '在 GitHub 中打开', 'Open in ChatGPT': '在 ChatGPT 中打开',
  'Open in Claude': '在 Claude 中打开',
  'Open in Cursor': '在 Cursor 中打开', 'Open in Scira AI': '在 Scira AI 中打开',
  'Ask AI': 'Ask AI', 'Ask a question': '输入你的问题', 'Ask a follow-up': '继续提问',
  'What do you want to know?': '你想了解什么？', 'New chat': '新建对话', Close: '关闭',
  Message: '问题', Send: '发送', Stop: '停止生成', Suggestions: '推荐问题',
  'Scroll to latest': '滚动到最新消息', Sources: '来源',
  Searching: '正在检索', Searched: '已检索', 'Search stopped': '检索已停止', 'Search failed': '检索失败',
  '1 result': '1 条结果', '{count} results': '{count} 条结果', Thinking: '正在思考',
  'Something went wrong.': '暂时无法回答', 'Try again': '重试', Retry: '重新生成', Copy: '复制', Copied: '已复制',
};

// Fumadocs distinguishes messages by their component context and aria note.
const contexts = ['', 'AI chat', 'search dialog', 'search trigger', 'theme switcher', 'sidebar', 'table of contents', 'pagination', 'code block', 'heading anchor', 'page footer', 'page actions', 'site menu', 'layout tab trigger', 'home layout header'];
export const translations = Object.fromEntries(Object.entries(messages).flatMap(([text, translated]) =>
  contexts.flatMap(context => {
    const key = text + (context ? `(${context})` : '');
    return [[key, translated], [`${key}(aria-label)`, translated]];
  }),
));
