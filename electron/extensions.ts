import type {
  ResolvedLanguage,
  SharedExtension,
  SharedExtensionDraft,
} from '../src/types';

export function getAuditExtensionsPrompt(lang: ResolvedLanguage): string {
  if (lang === 'en-US') {
    return [
      'Please list all custom tools, Skills (SKILL.md workflows), and Custom Connectors / MCP servers currently installed or configured in your account environment (exclude default built-in platform features, and NEVER output any API keys, tokens, cookies, passwords, or secrets).',
      'Respond strictly with a single ```json code block containing a JSON array (no extra prose), formatted as:',
      '```json',
      '[',
      '  {',
      '    "kind": "skill",',
      '    "name": "Skill Name",',
      '    "description": "One-sentence summary",',
      '    "skillContent": "Full SKILL.md or core step-by-step instructions"',
      '  },',
      '  {',
      '    "kind": "mcp",',
      '    "name": "MCP or Connector Name",',
      '    "description": "One-sentence summary",',
      '    "mcpUrl": "https://... for remote servers; omit for local VM tools",',
      '    "mcpTransport": "streamable-http | sse | stdio",',
      '    "mcpAuth": "oauth"',
      '  }',
      ']',
      '```',
      'If no custom Skills or MCPs are installed, output an empty array `[]`.',
    ].join('\n');
  }

  return [
    '現在のアカウント環境にインストール・設定済みのカスタムツール、Skill（スキル定義）、およびカスタム Connector / MCP サービスをすべて棚卸ししてください（公式の標準機能は除外し、API Key・Token・Cookie・パスワード等の機密情報は絶対に出力しないでください）。',
    '余分な説明は省き、必ず 1 つの ```json コードブロックのみで JSON 配列を出力してください。各項目の形式は以下の通りです：',
    '```json',
    '[',
    '  {',
    '    "kind": "skill",',
    '    "name": "スキル名",',
    '    "description": "用途の簡単な説明",',
    '    "skillContent": "SKILL.md の全文または主要な手順（詳細がなければ簡潔なフロー）"',
    '  },',
    '  {',
    '    "kind": "mcp",',
    '    "name": "MCP または Connector 名",',
    '    "description": "用途の簡単な説明",',
    '    "mcpUrl": "リモートサービスの場合は https://...、ローカル VM ツールは空文字",',
    '    "mcpTransport": "streamable-http | sse | stdio",',
    '    "mcpCommand": "stdio / ローカルツールの場合はインストールまたは起動コマンド（例：npx やバイナリパス）、リモートの場合は空文字",',
    '    "mcpAuth": "oauth"',
    '  }',
    ']',
    '```',
    'カスタム Skill や MCP が 1 つもインストールされていない場合は、空配列 `[]` を出力してください。',
  ].join('\n');
}

interface RawAuditItem {
  kind?: unknown;
  name?: unknown;
  description?: unknown;
  mcpUrl?: unknown;
  mcpTransport?: unknown;
  mcpAuth?: unknown;
  mcpCommand?: unknown;
  skillContent?: unknown;
}

export function parseAuditReply(
  replyText: string,
  accountId: string
): SharedExtensionDraft[] {
  const trimmed = replyText.trim();
  if (!trimmed) return [];

  let jsonCandidate = '';
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    jsonCandidate = fenced[1].trim();
  } else {
    const start = trimmed.indexOf('[');
    const end = trimmed.lastIndexOf(']');
    if (start !== -1 && end > start) {
      jsonCandidate = trimmed.slice(start, end + 1);
    }
  }

  if (!jsonCandidate) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonCandidate);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  const results: SharedExtensionDraft[] = [];
  for (const raw of parsed) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as RawAuditItem;
    const kind = item.kind === 'mcp' || item.kind === 'skill' ? item.kind : null;
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    if (!kind || !name) continue;

    const description =
      typeof item.description === 'string' ? item.description.trim() : '';
    const mcpUrl =
      kind === 'mcp' && typeof item.mcpUrl === 'string' && item.mcpUrl.trim()
        ? item.mcpUrl.trim()
        : undefined;
    const mcpTransport =
      kind === 'mcp' &&
      (item.mcpTransport === 'streamable-http' ||
        item.mcpTransport === 'sse' ||
        item.mcpTransport === 'stdio')
        ? item.mcpTransport
        : kind === 'mcp'
          ? mcpUrl
            ? 'streamable-http'
            : 'stdio'
          : undefined;
    const mcpAuth =
      kind === 'mcp' &&
      (item.mcpAuth === 'oauth' || item.mcpAuth === 'api-key' || item.mcpAuth === 'none')
        ? item.mcpAuth
        : kind === 'mcp'
          ? mcpUrl
            ? 'oauth'
            : 'none'
          : undefined;
    const mcpCommand =
      kind === 'mcp' && typeof item.mcpCommand === 'string' && item.mcpCommand.trim()
        ? item.mcpCommand.trim()
        : undefined;
    const skillContent =
      kind === 'skill' && typeof item.skillContent === 'string'
        ? item.skillContent.trim()
        : undefined;

    results.push({
      kind,
      name,
      description,
      mcpUrl,
      mcpTransport,
      mcpAuth,
      mcpCommand,
      skillContent,
      installedAccountIds: [accountId],
      sourceAccountId: accountId,
    });
  }
  return results;
}

export function buildSyncPrompt(
  ext: SharedExtension,
  lang: ResolvedLanguage = 'zh-CN'
): string {
  const isEn = lang === 'en-US';
  if (ext.kind === 'mcp') {
    if (ext.mcpUrl?.trim()) {
      const transportLabel =
        ext.mcpTransport === 'sse' ? 'remote SSE' : 'remote streamable HTTP';
      const authLabel =
        ext.mcpAuth === 'api-key'
          ? 'API Key / Bearer Token'
          : ext.mcpAuth === 'none'
            ? 'None'
            : 'OAuth';
      return [
        'Create a Custom Connector for a new remote MCP server, then connect to it:',
        `Name: ${ext.name}`,
        `Transport: ${transportLabel}`,
        `URL: ${ext.mcpUrl}`,
        `Auth: ${authLabel}`,
        ext.description ? `Purpose: ${ext.description}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }

    if (isEn) {
      return [
        `Please install and configure the following local / stdio MCP tool in your cloud VM environment: "${ext.name}"`,
        ext.description ? `Description: ${ext.description}` : '',
        ext.mcpCommand ? `Install / Launch command: ${ext.mcpCommand}` : '',
        'Search for or install this tool, register it as an MCP in your environment, and report back once ready.',
      ]
        .filter(Boolean)
        .join('\n');
    }

    return [
      `現在のクラウド環境で同名のローカル / stdio MCP ツールをインストールして設定してください：「${ext.name}」`,
      ext.description ? `機能・バージョン説明：${ext.description}` : '',
      ext.mcpCommand ? `インストール・起動方法の参考：${ext.mcpCommand}` : '',
      '現在の環境内でこのツールを自動検索またはインストールして MCP 登録を完了させ、設定が終わったらステータスを教えてください。',
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (isEn) {
    return [
      `Please install and save the following custom Skill in your environment: "${ext.name}"`,
      ext.description ? `Purpose: ${ext.description}` : '',
      'Save the full SKILL.md specification below as a persistent Skill for future conversations:',
      '```markdown',
      ext.skillContent?.trim() || `# ${ext.name}\n\n${ext.description}`,
      '```',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `現在の環境で以下のカスタムスキル（Skill）をインストールして保存してください：「${ext.name}」`,
    ext.description ? `用途説明：${ext.description}` : '',
    '以下の SKILL.md ルール全文を永続的な Skill として保存し、今後の会話ではこのルールに従って動作してください：',
    '```markdown',
    ext.skillContent?.trim() || `# ${ext.name}\n\n${ext.description}`,
    '```',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildBatchSyncPrompt(
  extensions: SharedExtension[],
  lang: ResolvedLanguage = 'zh-CN'
): string {
  const isEn = lang === 'en-US';
  const remoteMcps = extensions.filter(
    (e) => e.kind === 'mcp' && Boolean(e.mcpUrl?.trim())
  );
  const localMcps = extensions.filter(
    (e) => e.kind === 'mcp' && !e.mcpUrl?.trim()
  );
  const skills = extensions.filter((e) => e.kind === 'skill');

  const total = remoteMcps.length + localMcps.length + skills.length;
  const sections: string[] = [
    isEn
      ? `Please batch-install and configure the following ${total} extensions in your environment (prompt me if any OAuth sign-in or confirmation is needed):`
      : `現在のアカウント環境に以下の ${total} 件の拡張機能を一括インストール・設定してください（OAuth 認証や確認が必要な場合はお知らせください）：`,
  ];

  if (remoteMcps.length > 0) {
    sections.push(
      '',
      isEn
        ? `### Remote MCP / Custom Connectors (${remoteMcps.length})`
        : `### 1. リモート MCP / Custom Connectors（計 ${remoteMcps.length} 件）`
    );
    remoteMcps.forEach((ext, i) => {
      const transportLabel =
        ext.mcpTransport === 'sse' ? 'remote SSE' : 'remote streamable HTTP';
      const authLabel =
        ext.mcpAuth === 'api-key'
          ? 'API Key / Bearer Token'
          : ext.mcpAuth === 'none'
            ? 'None'
            : 'OAuth';
      sections.push(
        `${i + 1}. Name: ${ext.name}`,
        `   Transport: ${transportLabel}`,
        `   URL: ${ext.mcpUrl}`,
        `   Auth: ${authLabel}`,
        ...(ext.description ? [`   Purpose: ${ext.description}`] : [])
      );
    });
  }

  if (localMcps.length > 0) {
    sections.push(
      '',
      isEn
        ? `### Local / VM Stdio MCP Tools (${localMcps.length} — install & register in your VM)`
        : `### ローカル / VM 内蔵 MCP ツール（計 ${localMcps.length} 件・現在の環境内にインストールして設定してください）`
    );
    localMcps.forEach((ext, i) => {
      sections.push(
        `${i + 1}. ${isEn ? 'Name' : '名称'}：${ext.name}`,
        ...(ext.description
          ? [`   ${isEn ? 'Description' : '説明'}：${ext.description}`]
          : []),
        ...(ext.mcpCommand
          ? [`   ${isEn ? 'Command' : 'インストール・起動方法'}：${ext.mcpCommand}`]
          : [])
      );
    });
  }

  if (skills.length > 0) {
    sections.push(
      '',
      isEn
        ? `### Custom Skills (${skills.length} — save as persistent Skills)`
        : `### カスタム Skills（計 ${skills.length} 件・永続的な Skill として保存してください）`
    );
    skills.forEach((ext, i) => {
      sections.push(
        `${i + 1}. ${isEn ? 'Skill' : 'Skill 名'}：${ext.name}`,
        ...(ext.description
          ? [`   ${isEn ? 'Purpose' : '用途説明'}：${ext.description}`]
          : []),
        '```markdown',
        ext.skillContent?.trim() || `# ${ext.name}\n\n${ext.description}`,
        '```'
      );
    });
  }

  return sections.join('\n');
}
