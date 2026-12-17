import { Button, Group, List, Paper, Stack, Text, Title } from '@mantine/core';
import { formatResult, getUnit } from '../domain/logic';
import type { ConversionHistoryEntry } from '../domain/types';

interface HistoryListProps {
  /** 変換履歴（新しい順、最大5件） */
  history: ConversionHistoryEntry[];
  onClear: () => void;
}

/** 変換結果の履歴（直近5件）の表示とクリア。履歴は保存されず画面内のみで保持する。 */
export function HistoryList({ history, onClear }: HistoryListProps) {
  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="xs">
        <Group justify="space-between" align="center">
          <Title order={2} size="h4">
            変換履歴（直近5件）
          </Title>
          <Button variant="subtle" size="xs" onClick={onClear} disabled={history.length === 0}>
            履歴をクリア
          </Button>
        </Group>
        {history.length === 0 ? (
          <Text c="dimmed" size="sm">
            まだ履歴はありません
          </Text>
        ) : (
          <List aria-label="変換履歴一覧" spacing="xs">
            {history.map((entry, index) => (
              <List.Item
                key={`${index}-${entry.category}-${entry.fromUnit}-${entry.toUnit}-${entry.inputValue}`}
              >
                <Text ff="monospace" size="sm" style={{ wordBreak: 'break-all' }}>
                  {`${formatResult(entry.inputValue)} ${getUnit(entry.category, entry.fromUnit).symbol} → ${formatResult(entry.resultValue)} ${getUnit(entry.category, entry.toUnit).symbol}`}
                </Text>
              </List.Item>
            ))}
          </List>
        )}
      </Stack>
    </Paper>
  );
}
