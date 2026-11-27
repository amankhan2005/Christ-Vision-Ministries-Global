import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { StaffPortrait } from '../src/components/StaffPortrait.jsx';
import { LEADERS } from '../src/content/leaders.js';

const pastor = (photo) => ({ name: 'S. Melvin Waplo', honorific: 'Apostle', photo });

describe('StaffPortrait', () => {
  test('no photo → neutral silhouette avatar labelled with the person’s name (no empty box)', () => {
    const { container } = render(<StaffPortrait leader={pastor(null)} />);
    expect(screen.getByRole('img', { name: /Apostle S\. Melvin Waplo/ })).toHaveAttribute('data-portrait', 'avatar');
    expect(container.querySelector('svg')).toBeTruthy();
    expect(container.querySelector('.slot-empty')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });

  test('genuine photo URL → the photo, with the person’s name as alt text', () => {
    render(<StaffPortrait leader={pastor('/images/leaders/melvin-waplo.webp')} />);
    expect(screen.getByRole('img', { name: 'Apostle S. Melvin Waplo' })).toHaveAttribute('src', '/images/leaders/melvin-waplo.webp');
  });

  test('a photo that fails to load falls back to the avatar (never a broken-image icon)', () => {
    render(<StaffPortrait leader={pastor({ url: '/images/leaders/missing.webp' })} />);
    fireEvent.error(screen.getByRole('img', { name: 'Apostle S. Melvin Waplo' }));
    expect(screen.getByRole('img', { name: /profile photo not yet available/ })).toHaveAttribute('data-portrait', 'avatar');
  });

  test('a photo key from photos.js renders the responsive local photograph', () => {
    const { container } = render(<StaffPortrait leader={{ name: 'Moses Z. Makor', honorific: 'Pst.', photo: 'lead-makor' }} />);
    expect(container.querySelector('[data-photo="lead-makor"] img')).toHaveAttribute('alt', 'Pst. Moses Z. Makor');
  });

  test('every pastoral staff member renders a photo or an avatar', () => {
    for (const l of LEADERS.filter((x) => x.group === 'pastor')) {
      const { container, unmount } = render(<StaffPortrait leader={l} />);
      expect(container.querySelector('[data-portrait], [data-photo]'), l.name).toBeTruthy();
      unmount();
    }
  });
});
