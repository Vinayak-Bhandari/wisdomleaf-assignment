import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import App from '../App';

const branch1 = {
  branchId: 'b1',
  products: [
    { id: '001', name: 'Banana', unitPrice: 10, sold: 100 },
    { id: '002', name: 'Apple', unitPrice: 5, sold: 200 },
    { id: '003', name: 'Cherry', unitPrice: 20, sold: 50 },
  ],
};

const branch2 = {
  branchId: 'b2',
  products: [
    { id: '001', name: 'Banana', unitPrice: 10, sold: 50 },
    { id: '004', name: 'Date', unitPrice: 8, sold: 100 },
  ],
};

const branch3 = {
  branchId: 'b3',
  products: [
    { id: '002', name: 'Apple', unitPrice: 5, sold: 100 },
    { id: '005', name: 'Elderberry', unitPrice: 15, sold: 10 },
  ],
};

function getBodyRows() {
  const tbody = document.querySelector('tbody');
  return Array.from(tbody.querySelectorAll('tr'));
}

function getTotalRevenueText() {
  const tfoot = document.querySelector('tfoot');
  const cells = tfoot.querySelectorAll('td');
  return cells[cells.length - 1].textContent;
}

describe('App', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  function mockFetch() {
    const fetchMock = vi.fn((url) => {
      let data;
      if (url === 'api/branch1.json') data = branch1;
      else if (url === 'api/branch2.json') data = branch2;
      else if (url === 'api/branch3.json') data = branch3;
      else return Promise.reject(new Error(`Unexpected URL: ${url}`));

      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(data),
      });
    });
    global.fetch = fetchMock;
    return fetchMock;
  }

  it('fetches all three branch files', async () => {
    const fetchMock = mockFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Apple', { selector: 'td' })).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock).toHaveBeenCalledWith('api/branch1.json');
    expect(fetchMock).toHaveBeenCalledWith('api/branch2.json');
    expect(fetchMock).toHaveBeenCalledWith('api/branch3.json');
  });

  it('merges duplicate products and sums revenue', async () => {
    mockFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Banana', { selector: 'td' })).toBeInTheDocument();
    });

    const rows = getBodyRows();
    const bananaRow = rows.find((r) => r.textContent.includes('Banana'));
    expect(bananaRow).toBeDefined();
    expect(bananaRow.textContent).toContain('1,500.00');

    const appleRow = rows.find((r) => r.textContent.includes('Apple'));
    expect(appleRow).toBeDefined();
    expect(appleRow.textContent).toContain('1,500.00');
  });

  it('sorts products alphabetically by name', async () => {
    mockFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Banana', { selector: 'td' })).toBeInTheDocument();
    });

    const rows = getBodyRows();
    const names = rows.map((r) => r.querySelector('td').textContent);
    expect(names).toEqual(['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry']);
  });

  it('displays total revenue for all products', async () => {
    mockFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Banana', { selector: 'td' })).toBeInTheDocument();
    });

    expect(getTotalRevenueText()).toContain('4,950.00');
  });

  it('shows loading state initially', () => {
    mockFetch();
    render(<App />);
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });

  it('filters products case-insensitively and updates total', async () => {
    mockFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Banana', { selector: 'td' })).toBeInTheDocument();
    });

    const input = screen.getByLabelText(/Search/i);
    fireEvent.change(input, { target: { value: 'bAnAnA' } });

    await waitFor(() => {
      const rows = getBodyRows();
      expect(rows).toHaveLength(1);
      expect(rows[0].textContent).toContain('Banana');
    });

    expect(getTotalRevenueText()).toContain('1,500.00');
  });

  it('filters multiple matching products and sums their total', async () => {
    mockFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Banana', { selector: 'td' })).toBeInTheDocument();
    });

    const input = screen.getByLabelText(/Search/i);
    fireEvent.change(input, { target: { value: 'a' } });

    await waitFor(() => {
      const rows = getBodyRows();
      const names = rows.map((r) => r.querySelector('td').textContent);
      expect(names).toEqual(['Apple', 'Banana', 'Date']);
    });

    expect(getTotalRevenueText()).toContain('3,800.00');
  });

  it('shows no results message when filter matches nothing', async () => {
    mockFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Banana', { selector: 'td' })).toBeInTheDocument();
    });

    const input = screen.getByLabelText(/Search/i);
    fireEvent.change(input, { target: { value: 'xyz' } });

    await waitFor(() => {
      expect(screen.getByText(/No products found/i)).toBeInTheDocument();
    });

    expect(getTotalRevenueText()).toContain('0.00');
  });

  it('uses formatNumber for all displayed numbers', async () => {
    mockFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Banana', { selector: 'td' })).toBeInTheDocument();
    });

    const bananaRow = getBodyRows().find((r) =>
      r.textContent.includes('Banana')
    );
    expect(bananaRow.textContent).toContain('1,500.00');

    expect(getTotalRevenueText()).toContain('4,950.00');
  });

  it('shows error state when fetch fails', async () => {
    global.fetch = vi.fn(() => Promise.reject(new Error('Network error')));
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Error: Network error/i)).toBeInTheDocument();
    });
  });

  it('clearing the filter restores all products', async () => {
    mockFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Banana', { selector: 'td' })).toBeInTheDocument();
    });

    const input = screen.getByLabelText(/Search/i);
    fireEvent.change(input, { target: { value: 'cherry' } });

    await waitFor(() => {
      expect(getBodyRows()).toHaveLength(1);
    });

    fireEvent.change(input, { target: { value: '' } });

    await waitFor(() => {
      expect(getBodyRows()).toHaveLength(5);
    });
  });
});
