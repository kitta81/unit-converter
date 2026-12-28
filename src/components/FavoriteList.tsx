import { Button, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { useState } from 'react';
import {
  countFavoritesByCategory,
  formatFavoritesAsCsv,
  getCategory,
  getUnit,
} from '../domain/logic';
import type { FavoriteConversion } from '../domain/types';

interface FavoriteListProps {
  /** お気に入り変換（登録順） */
  favorites: FavoriteConversion[];
  onApply: (favorite: FavoriteConversion) => void;
  onRemove: (id: string) => void;
  /** お気に入りを全件削除する */
  onClearAll: () => void;
  /** IDを指定してお気に入りを1つ上へ移動する */
  onMoveUp: (id: string) => void;
}

function favoriteLabel(favorite: FavoriteConversion): string {
  const from = getUnit(favorite.category, favorite.fromUnit);
  const to = getUnit(favorite.category, favorite.toUnit);
  return `${getCategory(favorite.category).label} ${from.label} (${from.symbol}) → ${to.label} (${to.symbol})`;
}

/** お気に入り変換の一覧。カテゴリ別件数を常時表示し、タップで組み合わせを適用、CSVコピー・上へ移動・個別削除・全削除もできる。 */
export function FavoriteList({
  favorites,
  onApply,
  onRemove,
  onClearAll,
  onMoveUp,
}: FavoriteListProps) {
  const favoritesCsv = formatFavoritesAsCsv(favorites);
  // コピー結果の表示は、その内容をコピーしたときだけ出す（お気に入りが変わると自動的に戻る）
  const [copyState, setCopyState] = useState<{ csv: string; ok: boolean } | null>(null);
  const copied = copyState && copyState.csv === favoritesCsv ? copyState.ok : null;

  const handleCopyCsv = async () => {
    try {
      // 非セキュアなコンテキスト等では Clipboard API 自体が無い
      if (!navigator.clipboard) throw new Error('Clipboard API is not supported');
      await navigator.clipboard.writeText(favoritesCsv);
      setCopyState({ csv: favoritesCsv, ok: true });
    } catch {
      setCopyState({ csv: favoritesCsv, ok: false });
    }
  };

  const csvAriaLabel =
    copied === null
      ? 'お気に入りをCSVコピー'
      : copied
        ? 'お気に入りCSVをコピーしました'
        : 'お気に入りCSVをコピーできませんでした';

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="xs">
        <Group justify="space-between" align="center">
          <Title order={2} size="h4">
            お気に入り変換（{favorites.length}件）
          </Title>
          <Group gap="xs">
            <Button
              variant="subtle"
              size="xs"
              aria-live="polite"
              aria-label={csvAriaLabel}
              onClick={handleCopyCsv}
              disabled={favorites.length === 0}
            >
              {copied === null
                ? 'お気に入りをCSVコピー'
                : copied
                  ? 'CSVをコピーしました'
                  : 'CSVをコピーできませんでした'}
            </Button>
            <Button
              variant="subtle"
              size="xs"
              color="red"
              aria-label="お気に入りを全削除"
              onClick={onClearAll}
              disabled={favorites.length === 0}
            >
              お気に入りを全削除
            </Button>
          </Group>
        </Group>
        <Text c="dimmed" size="sm">
          カテゴリ別件数:{' '}
          {countFavoritesByCategory(favorites)
            .filter((entry) => entry.count > 0)
            .map((entry) => `${entry.label}${entry.count}件`)
            .join('、') || 'なし'}
        </Text>
        {favorites.length === 0 ? (
          <Text c="dimmed" size="sm">
            まだお気に入りはありません
          </Text>
        ) : (
          favorites.map((favorite, index) => {
            const label = favoriteLabel(favorite);
            return (
              <Group key={favorite.id} gap="xs" wrap="nowrap">
                <Button
                  variant="light"
                  style={{ flex: 1 }}
                  aria-label={`お気に入りを適用: ${label}`}
                  onClick={() => onApply(favorite)}
                >
                  {label}
                </Button>
                <Button
                  variant="subtle"
                  aria-label={`お気に入りを上へ移動: ${label}`}
                  onClick={() => onMoveUp(favorite.id)}
                  disabled={index === 0}
                >
                  上へ
                </Button>
                <Button
                  variant="subtle"
                  color="red"
                  aria-label={`お気に入りを削除: ${label}`}
                  onClick={() => onRemove(favorite.id)}
                >
                  削除
                </Button>
              </Group>
            );
          })
        )}
      </Stack>
    </Paper>
  );
}
