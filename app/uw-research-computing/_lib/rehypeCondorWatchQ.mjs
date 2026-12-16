/** @typedef {{ type: string, name?: string | null, tagName?: string, value?: string, properties?: { className?: string | string[] }, children?: Node[] }} Node */

const STATUS_COLORS = {
  '-': 'condor-watch-q-idle',
  '>': 'condor-watch-q-active',
  '=': 'condor-watch-q-active',
  '#': 'condor-watch-q-done',
};

const textContent = (node) =>
  node.type === 'text' ? node.value ?? '' : (node.children ?? []).map(textContent).join('');

const colorStatusLines = (code, source) => {
  const lineColors = source.split('\n').map((line) => {
    const colors = [];
    if (!/^\s*\d+\s/.test(line) && !/^\s*Total Progress:/.test(line)) return colors;

    for (const match of line.matchAll(/\[([^\]]*)\]/g)) {
      const start = (match.index ?? 0) + 1;
      for (let index = 0; index < match[1].length; index += 1) {
        const className = STATUS_COLORS[match[1][index]];
        if (className) colors[start + index] = className;
      }
    }

    return colors;
  });
  let lineIndex = 0;
  let columnIndex = 0;

  const transformText = (value) => {
    const result = [];
    let text = '';
    let className;

    const flush = () => {
      if (!text) return;
      result.push(
        className
          ? {
              type: 'element',
              tagName: 'span',
              properties: { className: [className] },
              children: [{ type: 'text', value: text }],
            }
          : { type: 'text', value: text }
      );
      text = '';
    };

    for (const character of value) {
      if (character === '\n') {
        flush();
        result.push({ type: 'text', value: character });
        lineIndex += 1;
        columnIndex = 0;
        continue;
      }

      const nextClass = lineColors[lineIndex]?.[columnIndex];
      columnIndex += 1;
      if (nextClass !== className) {
        flush();
        className = nextClass;
      }
      text += character;
    }
    flush();
    return result;
  };

  const transform = (children) => {
    const result = [];
    for (const child of children) {
      if (child.type === 'text' && typeof child.value === 'string') {
        result.push(...transformText(child.value));
      } else {
        if (child.children) child.children = transform(child.children);
        result.push(child);
      }
    }
    return result;
  };

  code.children = transform(code.children ?? []);
};

/** Color progress-bar markers in the one condor_watch_q example. */
export default function rehypeCondorWatchQ() {
  return (/** @type {Node} */ tree) => {
    const visit = (/** @type {Node} */ node, inTerminal = false) => {
      const insideTerminal =
        inTerminal ||
        ((node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') &&
          node.name === 'Terminal');

      if (
        insideTerminal &&
        node.type === 'element' &&
        node.tagName === 'code'
      ) {
        const source = textContent(node);
        if (source.includes('condor_watch_q')) colorStatusLines(node, source);
      }

      node.children?.forEach((child) => visit(child, insideTerminal));
    };

    visit(tree);
  };
}
