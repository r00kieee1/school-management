// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import router from './index';

async function open(path) {
  await router.push(path);
  return router.currentRoute.value;
}

describe('routes for sections and classes', () => {
  it('opens a section, a class and a student of a class the school has', async () => {
    expect((await open('/section/Primary')).name).not.toBe('NotFound');
    expect((await open('/class/Primary/Primary 1')).params).toEqual({ sectionName: 'Primary', className: 'Primary 1' });
    expect((await open('/class/Secondary/SS-3')).name).not.toBe('NotFound');
    expect((await open('/student/Nursery/Pre-Nursery/7')).params.studentId).toBe('7');
  });

  it('shows Not Found for a section the school does not have', async () => {
    expect((await open('/section/Tertiary')).name).toBe('NotFound');
    expect((await open('/class/Tertiary/Primary 1')).name).toBe('NotFound');
  });

  it('shows Not Found for a class the section does not have', async () => {
    expect((await open('/class/Primary/Anything')).name).toBe('NotFound');
    expect((await open('/class/Primary/JSS-1')).name).toBe('NotFound');
    expect((await open('/student/Primary/Anything/1')).name).toBe('NotFound');
  });

  it('opens the broadsheet of a class the school has, and only of those', async () => {
    const route = await open('/class/Primary/Primary 1/broadsheet');
    expect(route.name).not.toBe('NotFound');
    expect(route.params).toEqual({ sectionName: 'Primary', className: 'Primary 1' });
    expect(route.meta.crumb).toBe('Broadsheet');
    expect((await open('/class/Primary/Anything/broadsheet')).name).toBe('NotFound');
  });

  it('opens the report cards of a class the school has, and only of those', async () => {
    const route = await open('/class/Secondary/SS-1/report-cards');
    expect(route.name).not.toBe('NotFound');
    expect(route.params).toEqual({ sectionName: 'Secondary', className: 'SS-1' });
    expect(route.meta.crumb).toBe('Report Cards');
    expect((await open('/class/Secondary/SS-9/report-cards')).name).toBe('NotFound');
  });

  it('checks again when going from one class straight to another', async () => {
    await open('/class/Primary/Primary 1');
    expect((await open('/class/Primary/Primary 9')).name).toBe('NotFound');
  });

  it('keeps the address that was asked for', async () => {
    const route = await open('/class/Primary/Anything?tab=1');
    expect(route.fullPath).toBe('/class/Primary/Anything?tab=1');
  });

  it('leaves the other pages alone', async () => {
    expect((await open('/')).name).not.toBe('NotFound');
    expect((await open('/settings')).name).not.toBe('NotFound');
    expect((await open('/nope')).name).toBe('NotFound');
  });
});
