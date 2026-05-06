import { describe, expect, it } from '@jest/globals';

import { buildHeaders, shapeRows } from '../../src/services/data-shaper.service.js';

describe('buildHeaders', () => {
  it('lists scalar columns then flattened relation keys', () => {
    const config = {
      columns: ['id', 'total'],
      relations: {
        payment: { column: ['provider'] },
        shipping_infos: { relation: { location: { column: ['place'] } } },
      },
    };
    expect(buildHeaders(config)).toEqual([
      'id',
      'total',
      'payment.provider',
      'shipping_infos.location.place',
    ]);
  });
});

describe('shapeRows', () => {
  it('copies scalar columns as-is', () => {
    const rows = [{ id: 1, total: 10, ignored: 'no' }];
    const result = shapeRows(rows, { columns: ['id', 'total'] });
    expect(result).toEqual([{ id: 1, total: 10 }]);
  });

  it('flattens single-object relations', () => {
    const rows = [{ id: 1, payment: { provider: 'OM' } }];
    const result = shapeRows(rows, {
      columns: ['id'],
      relations: { payment: { column: ['provider'] } },
    });
    expect(result).toEqual([{ id: 1, 'payment.provider': 'OM' }]);
  });

  it('joins array-relation values with a single space', () => {
    const rows = [{ id: 1, items: [{ name: 'A' }, { name: 'B' }] }];
    const result = shapeRows(rows, {
      columns: ['id'],
      relations: { items: { column: ['name'] } },
    });
    expect(result).toEqual([{ id: 1, 'items.name': 'A B' }]);
  });

  it('returns null for missing relation values', () => {
    const rows = [{ id: 1 }];
    const result = shapeRows(rows, {
      columns: ['id'],
      relations: { customer: { column: ['email'] } },
    });
    expect(result).toEqual([{ id: 1, 'customer.email': null }]);
  });

  it('flattens nested relations through deep paths', () => {
    const rows = [
      { id: 1, shipping_infos: { location: { place: 'Dakar' }, shipment: { fees: 5 } } },
    ];
    const result = shapeRows(rows, {
      columns: ['id'],
      relations: {
        shipping_infos: {
          relation: { location: { column: ['place'] }, shipment: { column: ['fees'] } },
        },
      },
    });
    expect(result).toEqual([
      {
        id: 1,
        'shipping_infos.location.place': 'Dakar',
        'shipping_infos.shipment.fees': 5,
      },
    ]);
  });
});
