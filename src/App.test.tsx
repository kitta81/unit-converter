import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { SETTINGS_KEY } from './domain/storage';

function resultText(): string {
  return screen.getByLabelText('変換結果').textContent ?? '';
}

async function selectOption(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  optionName: string,
  // 変換元・変換先のように同名オプションが複数あるときの出現順
  index = 0,
) {
  await user.click(screen.getByRole('combobox', { name: label }));
  // Mantine 9.9 では jsdom 上でドロップダウンが非表示のままになり、
  // option のアクセシブルネームが取れないため、テキストで特定してクリックする
  const options = screen
    .getAllByRole('option', { hidden: true })
    .filter((el) => el.textContent === optionName);
  fireEvent.click(options[index]);
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('タイトルと既定の変換結果（30cm→inch）を表示する', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: '単位変換ツール' })).toBeInTheDocument();
    expect(resultText()).toBe('11.81102362 in');
  });

  it('入力値を変えると結果が変わる', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('変換する値'), { target: { value: '2.54' } });
    expect(resultText()).toBe('1 in');
  });

  it('全単位の一覧を表示する', () => {
    render(<App />);
    expect(screen.getByText('長さの全単位（10単位）')).toBeInTheDocument();
    const table = within(screen.getByRole('table'));
    expect(table.getByText('メートル (m)')).toBeInTheDocument();
    expect(table.getByText('0.3')).toBeInTheDocument();
  });

  it('カテゴリ別の単位数を選択肢と全単位一覧の見出しに表示する', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByText('長さの全単位（10単位）')).toBeInTheDocument();
    await selectOption(user, 'カテゴリ', '温度（3単位）');
    expect(screen.getByText('温度の全単位（3単位）')).toBeInTheDocument();
    await selectOption(user, 'カテゴリ', 'データ量（9単位）');
    expect(screen.getByText('データ量の全単位（9単位）')).toBeInTheDocument();
  });

  it('空入力・非数値ではエラーを表示しコピーを無効化する', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('変換する値'), { target: { value: '' } });
    expect(resultText()).toContain('入力してください');
    expect(screen.getByRole('button', { name: 'コピー' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('変換する値'), { target: { value: 'abc' } });
    expect(resultText()).toContain('数値を入力してください');
  });

  it('長さでは負の値をエラーにする', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('変換する値'), { target: { value: '-5' } });
    expect(resultText()).toContain('負の値は使えません');
  });

  it('カテゴリを温度に変えると摂氏→華氏になり、負の値も変換できる', async () => {
    const user = userEvent.setup();
    render(<App />);
    await selectOption(user, 'カテゴリ', '温度（3単位）');
    fireEvent.change(screen.getByLabelText('変換する値'), { target: { value: '-40' } });
    expect(resultText()).toBe('-40 ℉');
  });

  it('絶対零度未満はエラーになる', async () => {
    const user = userEvent.setup();
    render(<App />);
    await selectOption(user, 'カテゴリ', '温度（3単位）');
    fireEvent.change(screen.getByLabelText('変換する値'), { target: { value: '-300' } });
    expect(resultText()).toContain('絶対零度');
  });

  it('変換先を変えると結果の単位が変わる', async () => {
    const user = userEvent.setup();
    render(<App />);
    await selectOption(user, '変換先', 'メートル (m)', 1);
    expect(resultText()).toBe('0.3 m');
  });

  it('入れ替えると変換元・変換先が反転し、結果が入力になる', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '入れ替える' }));
    expect(screen.getByLabelText('変換する値')).toHaveValue('11.811023622');
    expect(resultText()).toBe('30 cm');
  });

  it('コピーボタンで結果をクリップボードへコピーする', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'コピー' }));
    expect(writeText).toHaveBeenCalledWith('11.81102362 in');
    expect(await screen.findByRole('button', { name: 'コピーしました' })).toBeInTheDocument();
  });

  it('設定は保存され、入力値は保存されない', async () => {
    const user = userEvent.setup();
    render(<App />);
    await selectOption(user, 'カテゴリ', '重さ（8単位）');
    const raw = localStorage.getItem(SETTINGS_KEY) ?? '';
    expect(JSON.parse(raw).settings).toEqual({
      category: 'weight',
      fromUnit: 'kg',
      toUnit: 'lb',
    });
    expect(raw).not.toContain('30');
  });

  it('小数点桁数を変えると結果と全単位一覧の表示が変わり、保存される', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await selectOption(user, '小数点桁数', '2桁');
    expect(resultText()).toBe('11.81 in');
    const table = within(screen.getByRole('table'));
    expect(table.getByText('0.30')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}').decimalPlaces).toBe(2);
    unmount();
    render(<App />);
    expect(resultText()).toBe('11.81 in');
  });

  it('保存済みの設定を復元する', () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        version: 1,
        settings: { category: 'temperature', fromUnit: 'celsius', toUnit: 'kelvin' },
      }),
    );
    render(<App />);
    expect(resultText()).toBe('303.15 K');
  });
});

describe('App（変換履歴）', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function settle() {
    act(() => {
      vi.advanceTimersByTime(800);
    });
  }

  it('初期表示は履歴に記録せず、値を変えて安定すると記録する', () => {
    render(<App />);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText('まだ履歴はありません')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('変換する値'), { target: { value: '2.54' } });
    act(() => {
      vi.advanceTimersByTime(799);
    });
    expect(screen.getByText('まだ履歴はありません')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(
      screen.getByRole('heading', { name: '変換履歴（直近5件・現在1件）' }),
    ).toBeInTheDocument();
    expect(screen.getByText('2.54 cm → 1 in')).toBeInTheDocument();
    // 履歴はlocalStorageに保存しない（設定キーだけが残る）
    expect(Object.keys(localStorage)).toEqual([SETTINGS_KEY]);
    expect(localStorage.getItem(SETTINGS_KEY)).not.toContain('2.54');
  });

  it('見出しに履歴の実件数が表示され、記録とクリアで増減する', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: '変換履歴（直近5件・現在0件）' }),
    ).toBeInTheDocument();

    const input = screen.getByLabelText('変換する値');
    fireEvent.change(input, { target: { value: '2.54' } });
    settle();
    fireEvent.change(input, { target: { value: '100' } });
    settle();
    expect(
      screen.getByRole('heading', { name: '変換履歴（直近5件・現在2件）' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '履歴をクリア' }));
    expect(
      screen.getByRole('heading', { name: '変換履歴（直近5件・現在0件）' }),
    ).toBeInTheDocument();
  });

  it('新しい順に表示し、エラー時は記録せず、クリアできる', () => {
    render(<App />);
    const input = screen.getByLabelText('変換する値');
    fireEvent.change(input, { target: { value: '2.54' } });
    settle();
    fireEvent.change(input, { target: { value: 'abc' } });
    settle();
    fireEvent.change(input, { target: { value: '100' } });
    settle();

    const items = within(screen.getByRole('list', { name: '変換履歴一覧' })).getAllByRole(
      'listitem',
    );
    expect(items.map((item) => item.textContent)).toEqual([
      '100 cm → 39.37007874 in',
      '2.54 cm → 1 in',
    ]);

    fireEvent.click(screen.getByRole('button', { name: '履歴をクリア' }));
    expect(screen.getByText('まだ履歴はありません')).toBeInTheDocument();
  });

  it('直近1件を入力へ戻すボタンで最新の履歴を復元し、重複記録しない', () => {
    render(<App />);
    const restoreButton = screen.getByRole('button', { name: '直近1件を入力へ戻す' });
    // 履歴が空のときは無効
    expect(restoreButton).toBeDisabled();

    const input = screen.getByLabelText('変換する値');
    fireEvent.change(input, { target: { value: '2.54' } });
    settle();
    fireEvent.change(input, { target: { value: '100' } });
    settle();
    expect(restoreButton).toBeEnabled();

    // 別の値を入力した状態から直近1件（100cm→in）へ戻す
    fireEvent.change(input, { target: { value: '5' } });
    fireEvent.click(restoreButton);
    expect(input).toHaveValue('100');
    expect(resultText()).toBe('39.37007874 in');

    // 安定しても復元した変換が履歴へ重複追加されない
    settle();
    const items = within(screen.getByRole('list', { name: '変換履歴一覧' })).getAllByRole(
      'listitem',
    );
    expect(items.map((item) => item.textContent)).toEqual([
      '100 cm → 39.37007874 in',
      '2.54 cm → 1 in',
    ]);
  });

  it('履歴を検索文字列で絞り込める', () => {
    render(<App />);
    const search = screen.getByLabelText('履歴を検索');
    // 履歴が空のときは無効
    expect(search).toBeDisabled();

    const input = screen.getByLabelText('変換する値');
    fireEvent.change(input, { target: { value: '2.54' } });
    settle();
    fireEvent.change(input, { target: { value: '100' } });
    settle();
    expect(search).toBeEnabled();

    fireEvent.change(search, { target: { value: '2.54' } });
    let items = within(screen.getByRole('list', { name: '変換履歴一覧' })).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['2.54 cm → 1 in']);

    fireEvent.change(search, { target: { value: 'キログラム' } });
    expect(screen.getByText('検索に一致する履歴はありません')).toBeInTheDocument();

    fireEvent.change(search, { target: { value: '' } });
    items = within(screen.getByRole('list', { name: '変換履歴一覧' })).getAllByRole('listitem');
    expect(items).toHaveLength(2);
  });

  it('履歴をコピーボタンで履歴全件を表示形式のままコピーする', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    const copyButton = screen.getByRole('button', { name: '履歴をコピー' });
    // 履歴が空のときは無効
    expect(copyButton).toBeDisabled();

    const input = screen.getByLabelText('変換する値');
    fireEvent.change(input, { target: { value: '2.54' } });
    settle();
    fireEvent.change(input, { target: { value: '100' } });
    settle();
    expect(copyButton).toBeEnabled();

    await act(async () => {
      fireEvent.click(copyButton);
    });
    expect(writeText).toHaveBeenCalledWith('100 cm → 39.37007874 in\n2.54 cm → 1 in');
    expect(screen.getByRole('button', { name: '履歴をコピーしました' })).toBeInTheDocument();
  });

  it('履歴カテゴリ別件数が表示され、記録とクリアで更新される', () => {
    render(<App />);
    expect(screen.getByText('履歴カテゴリ別件数: なし')).toBeInTheDocument();
    const input = screen.getByLabelText('変換する値');
    fireEvent.change(input, { target: { value: '2.54' } });
    settle();
    fireEvent.change(input, { target: { value: '100' } });
    settle();
    expect(screen.getByText('履歴カテゴリ別件数: 長さ2件')).toBeInTheDocument();
    // お気に入り側のラベルとは区別される
    expect(screen.getByText('カテゴリ別件数: なし')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '履歴をクリア' }));
    expect(screen.getByText('履歴カテゴリ別件数: なし')).toBeInTheDocument();
  });

  it('変換履歴の最古日時が表示される', () => {
    render(<App />);
    expect(screen.getByText('最古の履歴日時: 記録なし')).toBeInTheDocument();
    const input = screen.getByLabelText('変換する値');
    fireEvent.change(input, { target: { value: '2.54' } });
    settle();
    expect(
      screen.getByText(/最古の履歴日時: \d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '履歴をクリア' }));
    expect(screen.getByText('最古の履歴日時: 記録なし')).toBeInTheDocument();
  });

  it('履歴をCSVコピーボタンで履歴全件をCSV形式でコピーする', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    const copyButton = screen.getByRole('button', { name: '履歴をCSVコピー' });
    expect(copyButton).toBeDisabled();
    const input = screen.getByLabelText('変換する値');
    fireEvent.change(input, { target: { value: '100' } });
    settle();
    expect(copyButton).toBeEnabled();
    await act(async () => {
      fireEvent.click(copyButton);
    });
    expect(writeText).toHaveBeenCalledWith(
      'カテゴリ,入力値,変換元単位,結果,変換先単位\n長さ,100,cm,39.37007874,in',
    );
    expect(screen.getByRole('button', { name: '履歴をCSVコピーしました' })).toBeInTheDocument();
  });
});

describe('App（お気に入り変換）', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('お気に入り変換の見出しに件数が表示され、追加・削除で増減する', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('heading', { name: 'お気に入り変換（0件）' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'お気に入りに追加' }));
    expect(screen.getByRole('heading', { name: 'お気に入り変換（1件）' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'お気に入りから削除' }));
    expect(screen.getByRole('heading', { name: 'お気に入り変換（0件）' })).toBeInTheDocument();
  });

  it('現在の組み合わせをお気に入りに追加でき、保存される', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByText('まだお気に入りはありません')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'お気に入りに追加' }));

    expect(
      screen.getByRole('button', {
        name: 'お気に入りを適用: 長さ センチメートル (cm) → インチ (in)',
      }),
    ).toBeInTheDocument();
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    expect(raw.version).toBe(3);
    expect(raw.favorites).toHaveLength(1);
    expect(raw.favorites[0]).toMatchObject({
      category: 'length',
      fromUnit: 'cm',
      toUnit: 'inch',
    });
    // 入力値は保存しない
    expect(localStorage.getItem(SETTINGS_KEY)).not.toContain('"30"');
  });

  it('登録済みの組み合わせはボタンで削除でき、重複登録されない', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'お気に入りに追加' }));
    expect(screen.queryByRole('button', { name: 'お気に入りに追加' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'お気に入りから削除' }));
    expect(screen.getByText('まだお気に入りはありません')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}').favorites).toEqual([]);
  });

  it('お気に入りをタップすると組み合わせが適用され、個別に削除できる', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        version: 2,
        settings: { category: 'length', fromUnit: 'cm', toUnit: 'inch' },
        favorites: [
          { id: 'fav-1', category: 'temperature', fromUnit: 'celsius', toUnit: 'kelvin' },
        ],
      }),
    );
    render(<App />);
    expect(resultText()).toBe('11.81102362 in');

    await user.click(
      screen.getByRole('button', { name: 'お気に入りを適用: 温度 摂氏 (℃) → ケルビン (K)' }),
    );
    expect(resultText()).toBe('303.15 K');

    await user.click(
      screen.getByRole('button', { name: 'お気に入りを削除: 温度 摂氏 (℃) → ケルビン (K)' }),
    );
    expect(screen.getByText('まだお気に入りはありません')).toBeInTheDocument();
    // 削除しても現在の変換はそのまま
    expect(resultText()).toBe('303.15 K');
  });

  it('お気に入りを検索で絞り込め、件数表示は全件のままになる', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        version: 3,
        settings: { category: 'length', fromUnit: 'cm', toUnit: 'inch' },
        favorites: [
          { id: 'fav-1', category: 'length', fromUnit: 'cm', toUnit: 'inch' },
          { id: 'fav-2', category: 'temperature', fromUnit: 'celsius', toUnit: 'kelvin' },
        ],
        decimalPlaces: 'auto',
      }),
    );
    render(<App />);
    const search = screen.getByLabelText('お気に入りを検索');
    await user.type(search, '温度');
    expect(
      screen.getByRole('button', { name: 'お気に入りを適用: 温度 摂氏 (℃) → ケルビン (K)' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', {
        name: 'お気に入りを適用: 長さ センチメートル (cm) → インチ (in)',
      }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'お気に入り変換（2件）' })).toBeInTheDocument();
    await user.clear(search);
    await user.type(search, 'キログラム');
    expect(screen.getByText('検索に一致するお気に入りはありません')).toBeInTheDocument();
  });

  it('お気に入りが空になると検索がリセットされ、次に追加した項目が表示される', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        version: 3,
        settings: { category: 'length', fromUnit: 'cm', toUnit: 'inch' },
        favorites: [
          { id: 'fav-2', category: 'temperature', fromUnit: 'celsius', toUnit: 'kelvin' },
        ],
        decimalPlaces: 'auto',
      }),
    );
    render(<App />);
    await user.type(screen.getByLabelText('お気に入りを検索'), '温度');
    await user.click(screen.getByRole('button', { name: 'お気に入りを全削除' }));
    expect(screen.getByLabelText('お気に入りを検索')).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'お気に入りに追加' }));
    expect(
      screen.getByRole('button', {
        name: 'お気に入りを適用: 長さ センチメートル (cm) → インチ (in)',
      }),
    ).toBeInTheDocument();
  });

  it('お気に入りが空のとき検索欄は無効になる', () => {
    render(<App />);
    expect(screen.getByLabelText('お気に入りを検索')).toBeDisabled();
  });

  it('お気に入りを全削除でき、0件のときはボタンが無効になる', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        version: 3,
        settings: { category: 'length', fromUnit: 'cm', toUnit: 'inch' },
        favorites: [
          { id: 'fav-1', category: 'length', fromUnit: 'cm', toUnit: 'inch' },
          { id: 'fav-2', category: 'temperature', fromUnit: 'celsius', toUnit: 'kelvin' },
        ],
        decimalPlaces: 'auto',
      }),
    );
    render(<App />);
    expect(screen.getByRole('heading', { name: 'お気に入り変換（2件）' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'お気に入りを全削除' }));

    expect(screen.getByRole('heading', { name: 'お気に入り変換（0件）' })).toBeInTheDocument();
    expect(screen.getByText('まだお気に入りはありません')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}').favorites).toEqual([]);
    expect(screen.getByRole('button', { name: 'お気に入りを全削除' })).toBeDisabled();

    // 全削除後も個別追加が通常どおりできる
    await user.click(screen.getByRole('button', { name: 'お気に入りに追加' }));
    expect(screen.getByRole('heading', { name: 'お気に入り変換（1件）' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'お気に入りを全削除' })).toBeEnabled();
  });

  it('お気に入りを上へ移動でき、先頭の上へボタンは無効で、並び順が保存される', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        version: 3,
        settings: { category: 'length', fromUnit: 'cm', toUnit: 'inch' },
        favorites: [
          { id: 'fav-1', category: 'length', fromUnit: 'cm', toUnit: 'inch' },
          { id: 'fav-2', category: 'temperature', fromUnit: 'celsius', toUnit: 'kelvin' },
        ],
        decimalPlaces: 'auto',
      }),
    );
    render(<App />);
    const firstUp = screen.getByRole('button', {
      name: 'お気に入りを上へ移動: 長さ センチメートル (cm) → インチ (in)',
    });
    expect(firstUp).toBeDisabled();

    await user.click(
      screen.getByRole('button', {
        name: 'お気に入りを上へ移動: 温度 摂氏 (℃) → ケルビン (K)',
      }),
    );
    const applyButtons = screen.getAllByRole('button', { name: /^お気に入りを適用:/ });
    expect(applyButtons[0]).toHaveAccessibleName('お気に入りを適用: 温度 摂氏 (℃) → ケルビン (K)');
    expect(
      JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}').favorites.map(
        (f: { id: string }) => f.id,
      ),
    ).toEqual(['fav-2', 'fav-1']);
    // 移動後は温度が先頭になり、その上へボタンが無効になる
    expect(
      screen.getByRole('button', {
        name: 'お気に入りを上へ移動: 温度 摂氏 (℃) → ケルビン (K)',
      }),
    ).toBeDisabled();
  });

  it('変換元の単位名・記号で検索して候補を絞り込める', async () => {
    const user = userEvent.setup();
    render(<App />);
    const from = screen.getByRole('combobox', { name: '変換元' });
    await user.click(from);
    fireEvent.change(from, { target: { value: 'KM' } });
    // 変換元・変換先の両方の候補がDOMに残るため、出現数で絞り込みを確認する
    // （検索前は各単位が2件ずつ、絞り込み後は変換先側の1件だけが残る）
    const optionTexts = screen.getAllByRole('option', { hidden: true }).map((el) => el.textContent);
    expect(optionTexts.filter((text) => text === 'キロメートル (km)')).toHaveLength(2);
    expect(optionTexts.filter((text) => text === 'インチ (in)')).toHaveLength(1);
  });

  it('検索で該当する単位がないときはその旨を表示する', async () => {
    const user = userEvent.setup();
    render(<App />);
    const to = screen.getByRole('combobox', { name: '変換先' });
    await user.click(to);
    fireEvent.change(to, { target: { value: '存在しない単位' } });
    expect(await screen.findByText('該当する単位がありません')).toBeInTheDocument();
  });

  it('お気に入りをCSVコピーでき、0件では無効で、お気に入りが変わると表示が戻る', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    expect(screen.getByRole('button', { name: 'お気に入りをCSVコピー' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'お気に入りに追加' }));
    const copyButton = screen.getByRole('button', { name: 'お気に入りをCSVコピー' });
    expect(copyButton).toBeEnabled();
    await user.click(copyButton);
    expect(writeText).toHaveBeenCalledWith(
      'カテゴリ,変換元単位,変換先単位\n長さ,センチメートル (cm),インチ (in)',
    );
    expect(
      await screen.findByRole('button', { name: 'お気に入りCSVをコピーしました' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'お気に入りから削除' }));
    expect(screen.getByRole('button', { name: 'お気に入りをCSVコピー' })).toBeDisabled();
  });

  it('お気に入りのCSVコピーに失敗したら失敗を表示する', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'お気に入りに追加' }));
    await user.click(screen.getByRole('button', { name: 'お気に入りをCSVコピー' }));
    expect(
      await screen.findByRole('button', { name: 'お気に入りCSVをコピーできませんでした' }),
    ).toBeInTheDocument();
  });

  it('カテゴリ別お気に入り件数が表示され、追加・削除で更新される', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        version: 3,
        settings: { category: 'length', fromUnit: 'cm', toUnit: 'inch' },
        favorites: [
          { id: 'fav-1', category: 'temperature', fromUnit: 'celsius', toUnit: 'kelvin' },
        ],
        decimalPlaces: 'auto',
      }),
    );
    render(<App />);
    expect(screen.getByText('カテゴリ別件数: 温度1件')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'お気に入りに追加' }));
    expect(screen.getByText('カテゴリ別件数: 長さ1件、温度1件')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'お気に入りを全削除' }));
    expect(screen.getByText('カテゴリ別件数: なし')).toBeInTheDocument();
  });
});
