import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { MaskedLines, Prose, inline } from '../src/lib/text.jsx';

describe('design text markup', () => {
  test('*emphasis* becomes <em>', () => {
    render(<h2>{inline('Many gifts, *one body.*')}</h2>);
    expect(screen.getByRole('heading').innerHTML).toBe('Many gifts, <em>one body.</em>');
  });
  test('hero heading lines become masked lines with data-line', () => {
    const { container } = render(<h1><MaskedLines text={'Raising Kingdom\nLeaders,\n*Transforming Nations*'} /></h1>);
    expect(container.querySelectorAll('.line-mask [data-line]')).toHaveLength(3);
    expect(container.querySelector('em').textContent).toBe('Transforming Nations');
  });
  test('prose: paragraphs, bullet lists and a lead line', () => {
    const { container } = render(<Prose text={'God First: Learn with Us Today\n\nWhen you join, you’ll:\n- Impact lives\n- Grow spiritually\n\nLast paragraph.'} />);
    expect(container.querySelector('.prose-lead').textContent).toBe('God First: Learn with Us Today');
    expect(container.querySelectorAll('li')).toHaveLength(2);
    expect(container.querySelectorAll('p')).toHaveLength(3);
  });
});
