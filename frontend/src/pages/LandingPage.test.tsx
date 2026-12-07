import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LandingPage } from './LandingPage';

describe('LandingPage', () => {
  it('presents the marketing promise and working entry links', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'MarketMate AI' })).toBeInTheDocument();
    expect(screen.getByText('Your business deserves better marketing.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /get started free/i })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: /explore features/i })).toHaveAttribute('href', '#features');
  });
});
