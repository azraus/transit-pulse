import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { UrbanHeader } from './UrbanHeader';
import { UrbanHero } from './UrbanHero';

describe('UrbanHeader', () => {
  it('shows the signature wordmark with one accessible name', () => {
    render(<UrbanHeader language="tr" dark={false} onLanguageChange={() => {}} onThemeToggle={() => {}} />);
    expect(screen.getByRole('img', { name: 'TransitPulse — Urban Intelligence' })).toBeInTheDocument();
    expect(screen.getByText('Ankara')).toBeInTheDocument();
  });

  it('switches language and theme', () => {
    const onLanguageChange = vi.fn();
    const onThemeToggle = vi.fn();
    const { rerender } = render(
      <UrbanHeader language="tr" dark={false} onLanguageChange={onLanguageChange} onThemeToggle={onThemeToggle} />,
    );
    expect(screen.getByRole('button', { name: 'TR' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(onLanguageChange).toHaveBeenCalledWith('en');
    fireEvent.click(screen.getByRole('button', { name: 'Koyu tema' }));
    expect(onThemeToggle).toHaveBeenCalledTimes(1);
    rerender(<UrbanHeader language="en" dark onLanguageChange={onLanguageChange} onThemeToggle={onThemeToggle} />);
    expect(screen.getByRole('button', { name: 'Light theme' })).toBeInTheDocument();
  });
});

describe('UrbanHero', () => {
  it('keeps the banner text live and the artwork decorative', () => {
    const { container } = render(<UrbanHero language="en" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Move with the rhythm of the city.' })).toBeInTheDocument();
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('alt', '');
    expect(img?.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
