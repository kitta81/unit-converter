import { Button, Group, List, Paper, Stack, Text, Title } from '@mantine/core';
import { useEffect, useState } from 'react';
import { formatResult, getUnit } from '../domain/logic';
import type { ConversionHistoryEntry, DecimalPlaces } from '../domain/types';

interface HistoryListProps {
  /** 変換履歴（新しい順、最大5件） */
  history: ConversionHistoryEntry[];
  onClear: () => void;
  /** 直近1件（先頭）を入力へ戻す */
  onRestoreLatest: () => void;
  /** 結果表示の小数点桁数（入力値は従来表示） */
  decimalPlaces: DecimalPlaces;
}

/** 変換結果の履歴（直近5件）の表示・コピー・クリア・直近1件の入力への復元。履歴は保存されず画面内のみで保持する。 */
export function HistoryList({ history, onClear, onRestoreLatest, decimalPlaces }: HistoryListProps) {
  const entryText = (entry: ConversionHistoryEntry) =>
    `${formatResult(entry.inputValue)} ${getUnit(entry.category, entry.fromUnit).symbol} → ${formatResult(entry.resultValue, decimalPlaces)} ${getUnit(entry.category, entry.toUnit).symbol}`;
  const historyText = history.map(entryText).join('\n');
  // コピー済み表示は「その履歴をコピーしたとき」だけ出す（履歴が変わると自動的に戻る）
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const copied = historyText !== '' && copiedText === historyText;
  // 履歴が変わったらコピー済み表示を消す（同じ履歴に戻ったときに復活しないように）
  useEffect(() => {
    setCopiedText(null);
  }, [historyText]);

  const handleCopy = async () => {
    if (historyText === '') return;
    try {
      await navigator.clipboard.writeText(historyText);
      setCopiedText(historyText);
    } catch {
      setCopiedText(null);
    }
  };

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="xs">
        <Group justify="space-between" align="center">
          <Title order={2} size="h4">
            変換履歴（直近5件）
          </Title>
          <Group gap="xs">
            <Button
              variant="subtle"
              size="xs"
              onClick={onRestoreLatest}
              disabled={history.length === 0}
            >
              直近1件を入力へ戻す
            </Button>
            <Button
              variant="subtle"
              size="xs"
              onClick={handleCopy}
              disabled={history.length === 0}
            >
              {copied ? '履歴をコピーしました' : '履歴をコピー'}
            </Button>
            <Button variant="subtle" size="xs" onClick={onClear} disabled={history.length === 0}>
              履歴をクリア
            </Button>
          </Group>
        </Group>
        {history.length === 0 ? (
          <Text c="dimmed" size="sm">
            まだ履歴はありません
          </Text>
        ) : (
          <List aria-label="変換履歴一覧" spacing="xs">
            {history.map((entry) => (
              <List.Item key={entry.id}>
                <Text ff="monospace" size="sm" style={{ wordBreak: 'break-all' }}>
                  {entryText(entry)}
                </Text>
              </List.Item>
            ))}
          </List>
        )}
      </Stack>
    </Paper>
  );
}
