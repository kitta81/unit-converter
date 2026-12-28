import { Button, Group, List, Paper, Stack, Text, TextInput, Title } from '@mantine/core';
import { useState } from 'react';
import {
  countHistoryByCategory,
  filterHistory,
  formatHistoryAsCsv,
  formatHistoryDateTime,
  oldestHistoryDate,
  formatResult,
  getUnit,
} from '../domain/logic';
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

/** 変換結果の履歴（直近5件）の表示・検索絞り込み・コピー・CSVコピー・クリア・直近1件の入力への復元。履歴は保存されず画面内のみで保持する。絞り込みは表示だけに効き、コピー・クリア・復元は全件に対して働く。 */
export function HistoryList({
  history,
  onClear,
  onRestoreLatest,
  decimalPlaces,
}: HistoryListProps) {
  const entryText = (entry: ConversionHistoryEntry) =>
    `${formatResult(entry.inputValue)} ${getUnit(entry.category, entry.fromUnit).symbol} → ${formatResult(entry.resultValue, decimalPlaces)} ${getUnit(entry.category, entry.toUnit).symbol}`;
  const historyText = history.map(entryText).join('\n');
  // コピー済み表示は「その履歴（配列そのもの）をコピーしたとき」だけ出す。
  // 履歴が変わると新しい配列になるため表示は戻り、同じ内容に戻っても復活しない
  const [copiedFor, setCopiedFor] = useState<ConversionHistoryEntry[] | null>(null);
  const [copiedCsvText, setCopiedCsvText] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const visibleHistory = filterHistory(history, query, decimalPlaces);
  const copied = history.length > 0 && copiedFor === history;
  const historyCsv = formatHistoryAsCsv(history, decimalPlaces);
  const oldestDate = oldestHistoryDate(history);
  const csvCopied = history.length > 0 && copiedCsvText === historyCsv;

  const handleCopy = async () => {
    if (historyText === '') return;
    try {
      await navigator.clipboard.writeText(historyText);
      setCopiedFor(history);
    } catch {
      setCopiedFor(null);
    }
  };

  const handleCopyCsv = async () => {
    if (history.length === 0) return;
    try {
      await navigator.clipboard.writeText(historyCsv);
      setCopiedCsvText(historyCsv);
    } catch {
      setCopiedCsvText(null);
    }
  };

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="xs">
        <Group justify="space-between" align="center">
          <Title order={2} size="h4">
            変換履歴（直近5件・現在{history.length}件）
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
            <Button variant="subtle" size="xs" onClick={handleCopy} disabled={history.length === 0}>
              {copied ? '履歴をコピーしました' : '履歴をコピー'}
            </Button>
            <Button
              variant="subtle"
              size="xs"
              onClick={handleCopyCsv}
              disabled={history.length === 0}
            >
              {csvCopied ? '履歴をCSVコピーしました' : '履歴をCSVコピー'}
            </Button>
            <Button variant="subtle" size="xs" onClick={onClear} disabled={history.length === 0}>
              履歴をクリア
            </Button>
          </Group>
        </Group>
        <Text c="dimmed" size="sm">
          履歴カテゴリ別件数:{' '}
          {countHistoryByCategory(history)
            .filter((entry) => entry.count > 0)
            .map((entry) => `${entry.label}${entry.count}件`)
            .join('、') || 'なし'}
        </Text>
        <Text c="dimmed" size="sm">
          最古の履歴日時: {oldestDate ? formatHistoryDateTime(oldestDate) : '記録なし'}
        </Text>
        <TextInput
          label="履歴を検索"
          placeholder="単位・値で絞り込み"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          disabled={history.length === 0}
        />
        {history.length === 0 ? (
          <Text c="dimmed" size="sm">
            まだ履歴はありません
          </Text>
        ) : visibleHistory.length === 0 ? (
          <Text c="dimmed" size="sm">
            検索に一致する履歴はありません
          </Text>
        ) : (
          <List aria-label="変換履歴一覧" spacing="xs">
            {visibleHistory.map((entry) => (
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
