import {
  Button,
  Container,
  Group,
  MantineProvider,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { FavoriteList } from './components/FavoriteList';
import { HistoryList } from './components/HistoryList';
import { ResultDisplay } from './components/ResultDisplay';
import {
  CATEGORIES,
  DECIMAL_PLACES_OPTIONS,
  addFavorite,
  addToHistory,
  convert,
  convertToAll,
  filterUnits,
  formatResult,
  getCategory,
  getUnit,
  isFavorite,
  moveFavoriteUp,
  parseInput,
  removeFavorite,
  settingsForCategory,
  swapUnits,
} from './domain/logic';
import { loadPersistedState, savePersistedState } from './domain/storage';
import type {
  CategoryId,
  ConversionHistoryEntry,
  ConverterSettings,
  DecimalPlaces,
  FavoriteConversion,
} from './domain/types';

// カテゴリは静的定数のため、選択肢（単位数付きラベル）は一度だけ生成する
const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({
  value: c.id,
  label: `${c.label}（${c.units.length}単位）`,
}));

export default function App() {
  const [initialState] = useState(loadPersistedState);
  const [settings, setSettings] = useState<ConverterSettings>(initialState.settings);
  const [favorites, setFavorites] = useState<FavoriteConversion[]>(initialState.favorites);
  const [decimalPlaces, setDecimalPlaces] = useState<DecimalPlaces>(initialState.decimalPlaces);
  const [input, setInput] = useState('30');

  useEffect(() => {
    savePersistedState(settings, favorites, decimalPlaces);
  }, [settings, favorites, decimalPlaces]);

  const category = getCategory(settings.category);
  const unitOptions = category.units.map((u) => ({
    value: u.id,
    label: `${u.label} (${u.symbol})`,
  }));
  // 単位名・記号での検索絞り込み（Mantine Select の filter に渡す）
  const filterUnitOptions = ({
    options,
    search,
  }: {
    options: ({ value: string; label: string } | { group: unknown; items: unknown[] })[];
    search: string;
  }) => {
    const matchedIds = new Set(filterUnits(category.units, search).map((u) => u.id));
    return options.filter(
      (option): option is { value: string; label: string } =>
        'value' in option && matchedIds.has(option.value),
    );
  };
  const parsed = parseInput(input, settings.category, settings.fromUnit);
  const result = parsed.ok
    ? convert(parsed.value, settings.category, settings.fromUnit, settings.toUnit)
    : null;
  const allResults = parsed.ok
    ? convertToAll(parsed.value, settings.category, settings.fromUnit)
    : [];

  // 変換履歴は画面内のみで保持し、localStorageには保存しない（入力値を保存しない方針）
  const [history, setHistory] = useState<ConversionHistoryEntry[]>([]);
  const inputValue = parsed.ok ? parsed.value : null;
  const conversionKey =
    inputValue === null
      ? null
      : `${settings.category}|${settings.fromUnit}|${settings.toUnit}|${inputValue}`;
  // 初期表示の変換は記録しないため、最初に見た変換を「記録済み」として覚えておく
  const recordedKeyRef = useRef<string | null>(conversionKey);

  useEffect(() => {
    if (conversionKey === null || inputValue === null || result === null) return;
    if (conversionKey === recordedKeyRef.current) return;
    // 入力途中の値で履歴が埋まらないよう、800ms安定してから記録する
    const timer = setTimeout(() => {
      recordedKeyRef.current = conversionKey;
      const entry: ConversionHistoryEntry = {
        id: crypto.randomUUID(),
        category: settings.category,
        fromUnit: settings.fromUnit,
        toUnit: settings.toUnit,
        inputValue,
        resultValue: result,
        recordedAt: new Date().toISOString(),
      };
      setHistory((prev) => addToHistory(prev, entry));
    }, 800);
    return () => clearTimeout(timer);
  }, [conversionKey, inputValue, result, settings.category, settings.fromUnit, settings.toUnit]);

  const handleCategoryChange = (value: string | null) => {
    if (value === null) return;
    setSettings(settingsForCategory(value as CategoryId));
  };

  const currentIsFavorite = isFavorite(favorites, settings);

  const handleToggleFavorite = () => {
    if (currentIsFavorite) {
      const target = favorites.find(
        (favorite) =>
          favorite.category === settings.category &&
          favorite.fromUnit === settings.fromUnit &&
          favorite.toUnit === settings.toUnit,
      );
      if (target) setFavorites((prev) => removeFavorite(prev, target.id));
    } else {
      // ID生成は状態更新関数の外で行う（updaterは純粋関数であるべきため）
      const id = crypto.randomUUID();
      setFavorites((prev) => addFavorite(prev, settings, id));
    }
  };

  const handleApplyFavorite = (favorite: FavoriteConversion) => {
    setSettings({
      category: favorite.category,
      fromUnit: favorite.fromUnit,
      toUnit: favorite.toUnit,
    });
  };

  const handleRestoreLatestHistory = () => {
    const latest = history[0];
    if (!latest) return;
    // 復元した変換を履歴へ重複追加しないよう、記録済みとして扱う
    recordedKeyRef.current = `${latest.category}|${latest.fromUnit}|${latest.toUnit}|${latest.inputValue}`;
    setSettings({
      category: latest.category,
      fromUnit: latest.fromUnit,
      toUnit: latest.toUnit,
    });
    setInput(String(latest.inputValue));
  };

  const handleSwap = () => {
    // 入れ替え後は、直前の結果を新しい入力にして往復できるようにする
    // 表示用の丸めより少し高精度に渡し、往復で値がずれないようにする
    if (result !== null) setInput(String(Number(result.toPrecision(12))));
    setSettings((prev) => swapUnits(prev));
  };

  return (
    <MantineProvider defaultColorScheme="auto">
      <Container size="sm" py="xl">
        <Stack gap="lg">
          <div>
            <Title order={1}>単位変換ツール</Title>
            <Text c="dimmed">
              長さ・重さ・温度・体積・面積・速さ・時間・データ量の単位を変換します。計算はブラウザ内だけで行われます。
            </Text>
          </div>

          <Select
            label="カテゴリ"
            data={CATEGORY_OPTIONS}
            value={settings.category}
            onChange={handleCategoryChange}
            allowDeselect={false}
          />

          <TextInput
            label="変換する値"
            value={input}
            onChange={(event) => setInput(event.currentTarget.value)}
            inputMode="decimal"
            placeholder="例: 30"
          />

          <Group grow align="flex-end">
            <Select
              label="変換元"
              data={unitOptions}
              value={settings.fromUnit}
              onChange={(value) => value && setSettings({ ...settings, fromUnit: value })}
              allowDeselect={false}
              searchable
              filter={filterUnitOptions}
              nothingFoundMessage="該当する単位がありません"
            />
            <Select
              label="変換先"
              data={unitOptions}
              value={settings.toUnit}
              onChange={(value) => value && setSettings({ ...settings, toUnit: value })}
              allowDeselect={false}
              searchable
              filter={filterUnitOptions}
              nothingFoundMessage="該当する単位がありません"
            />
          </Group>

          <Group grow>
            <Button variant="light" onClick={handleSwap}>
              入れ替える
            </Button>
            <Button variant={currentIsFavorite ? 'filled' : 'light'} onClick={handleToggleFavorite}>
              {currentIsFavorite ? 'お気に入りから削除' : 'お気に入りに追加'}
            </Button>
          </Group>

          <Select
            label="小数点桁数"
            data={DECIMAL_PLACES_OPTIONS.map((option) => ({
              value: String(option),
              label: option === 'auto' ? '自動' : `${option}桁`,
            }))}
            value={String(decimalPlaces)}
            onChange={(value) => {
              if (value === null) return;
              setDecimalPlaces(value === 'auto' ? 'auto' : (Number(value) as DecimalPlaces));
            }}
            allowDeselect={false}
          />

          <ResultDisplay
            result={result}
            symbol={getUnit(settings.category, settings.toUnit).symbol}
            error={parsed.ok ? null : parsed.error}
            decimalPlaces={decimalPlaces}
          />

          <FavoriteList
            favorites={favorites}
            onApply={handleApplyFavorite}
            onRemove={(id) => setFavorites((prev) => removeFavorite(prev, id))}
            onClearAll={() => setFavorites([])}
            onMoveUp={(id) => setFavorites((prev) => moveFavoriteUp(prev, id))}
          />

          <HistoryList
            history={history}
            onClear={() => setHistory([])}
            onRestoreLatest={handleRestoreLatestHistory}
            decimalPlaces={decimalPlaces}
          />

          {allResults.length > 0 && (
            <Paper withBorder p="md" radius="md">
              <Stack gap="xs">
                <Text fw={500}>
                  {category.label}の全単位（{category.units.length}単位）
                </Text>
                <Table>
                  <Table.Tbody>
                    {allResults.map(({ unit, value }) => (
                      <Table.Tr key={unit.id}>
                        <Table.Td>
                          {unit.label} ({unit.symbol})
                        </Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}>
                          {formatResult(value, decimalPlaces)}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Stack>
            </Paper>
          )}
        </Stack>
      </Container>
    </MantineProvider>
  );
}
