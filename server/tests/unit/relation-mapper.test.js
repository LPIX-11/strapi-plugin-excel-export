import { describe, expect, it } from '@jest/globals';

import {
  buildPopulate,
  buildRelationDescriptors,
} from '../../src/services/relation-mapper.service.js';

describe('buildRelationDescriptors', () => {
  it('returns [] when relations is missing', () => {
    expect(buildRelationDescriptors(undefined)).toEqual([]);
    expect(buildRelationDescriptors({})).toEqual([]);
  });

  it('flattens single-level relations with `column`', () => {
    const result = buildRelationDescriptors({ payment: { column: ['provider'] } });
    expect(result).toEqual([
      { flatKey: 'payment.provider', relationKey: 'payment', innerPath: 'provider' },
    ]);
  });

  it('accepts plural `columns` as alias for `column`', () => {
    const result = buildRelationDescriptors({ payment: { columns: ['provider', 'status'] } });
    expect(result).toEqual([
      { flatKey: 'payment.provider', relationKey: 'payment', innerPath: 'provider' },
      { flatKey: 'payment.status', relationKey: 'payment', innerPath: 'status' },
    ]);
  });

  it('flattens nested relations one level deep', () => {
    const result = buildRelationDescriptors({
      shipping_infos: {
        relation: {
          location: { column: ['place'] },
          shipment: { column: ['fees'] },
        },
      },
    });
    expect(result).toEqual([
      {
        flatKey: 'shipping_infos.location.place',
        relationKey: 'shipping_infos',
        innerPath: 'location.place',
      },
      {
        flatKey: 'shipping_infos.shipment.fees',
        relationKey: 'shipping_infos',
        innerPath: 'shipment.fees',
      },
    ]);
  });
});

describe('buildPopulate', () => {
  it('returns {} when relations is missing', () => {
    expect(buildPopulate(undefined)).toEqual({});
  });

  it('uses `populate: true` for relations without nesting', () => {
    expect(buildPopulate({ payment: { column: ['provider'] } })).toEqual({ payment: true });
  });

  it('expands nested relations to populate.populate', () => {
    expect(
      buildPopulate({
        shipping_infos: {
          relation: { location: { column: ['place'] }, shipment: { column: ['fees'] } },
        },
      })
    ).toEqual({ shipping_infos: { populate: { location: true, shipment: true } } });
  });
});
