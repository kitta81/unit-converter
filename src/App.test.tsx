import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
  const options = await screen.findAllByRole('option', { name: optionName, hidden: true });
  await user.click(options[index]);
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
    expect(screen.getByText('長さの全単位')).toBeInTheDocument();
    const table = within(screen.getByRole('table'));
    expect(table.getByText('メートル (m)')).toBeInTheDocument();
    expect(table.getByText('0.3')).toBeInTheDocument();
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
    await selectOption(user, 'カテゴリ', '温度');
    fireEvent.change(screen.getByLabelText('変換する値'), { target: { value: '-40' } });
    expect(resultText()).toBe('-40 ℉');
  });

  it('絶対零度未満はエラーになる', async () => {
    const user = userEvent.setup();
    render(<App />);
    await selectOption(user, 'カテゴリ', '温度');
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
    await selectOption(user, 'カテゴリ', '重さ');
    const raw = localStorage.getItem(SETTINGS_KEY) ?? '';
    expect(JSON.parse(raw).settings).toEqual({
      category: 'weight',
      fromUnit: 'kg',
      toUnit: 'lb',
    });
    expect(raw).not.toContain('30');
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
