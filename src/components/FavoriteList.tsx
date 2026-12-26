import { Button, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { getCategory, getUnit } from '../domain/logic';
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

/** お気に入り変換の一覧。タップで組み合わせを適用し、上へ移動・個別削除・全削除もできる。 */
export function FavoriteList({
  favorites,
  onApply,
  onRemove,
  onClearAll,
  onMoveUp,
}: FavoriteListProps) {
  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="xs">
        <Group justify="space-between" align="center">
          <Title order={2} size="h4">
            お気に入り変換（{favorites.length}件）
          </Title>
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
