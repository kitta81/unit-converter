import { Button, Group, Paper, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { formatResult } from '../domain/logic';
import type { DecimalPlaces } from '../domain/types';

interface ResultDisplayProps {
  /** 変換結果。入力が不正なときは null */
  result: number | null;
  /** 変換先の記号（例: in） */
  symbol: string;
  /** 入力エラーの文言。正常時は null */
  error: string | null;
  /** 結果表示の小数点桁数 */
  decimalPlaces: DecimalPlaces;
}

/** 変換結果の表示とコピー。 */
export function ResultDisplay({ result, symbol, error, decimalPlaces }: ResultDisplayProps) {
  const text = result === null ? null : `${formatResult(result, decimalPlaces)} ${symbol}`;
  // コピー済み表示は「その結果をコピーしたとき」だけ出す（結果が変わると自動的に戻る）
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const copied = text !== null && copiedText === text;

  const handleCopy = async () => {
    if (text === null) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
    } catch {
      setCopiedText(null);
    }
  };

  return (
    <Stack gap="sm">
      <Paper withBorder p="md" radius="md">
        {error !== null || text === null ? (
          <Text c="red" aria-label="変換結果">
            {error ?? '値を入力してください'}
          </Text>
        ) : (
          <Text ff="monospace" size="xl" style={{ wordBreak: 'break-all' }} aria-label="変換結果">
            {text}
          </Text>
        )}
      </Paper>
      <Group justify="flex-end">
        <Button variant="light" onClick={handleCopy} disabled={text === null}>
          {copied ? 'コピーしました' : 'コピー'}
        </Button>
      </Group>
    </Stack>
  );
}
