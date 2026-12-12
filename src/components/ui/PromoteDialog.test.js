// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';
import PromoteDialog from './PromoteDialog.vue';

const period = { session: '2026/2027', term: 3 };
const students = [
  { id: 3, fullName: 'Chidi Okafor' },
  { id: 1, fullName: 'Amina Bello' },
  { id: 2, fullName: 'Bola Adewale' },
];

let wrapper;

function open(section, cls, props = {}) {
  wrapper = mount(PromoteDialog, {
    props: { visible: true, cls: { section, class: cls }, students, period, ...props },
    attachTo: document.body,
  });
  return wrapper;
}

const boxes = w => w.findAll('.promote-list input');
const tickedNames = w => w.findAll('.promote-list li').filter(li => li.find('input').element.checked).map(li => li.text());
const target = w => w.find('.promote-select').element.selectedOptions[0].text;
const confirm = w => w.find('.btn-confirm');

afterEach(() => {
  wrapper?.unmount();
});

describe('opening', () => {
  it('shows nothing until it is visible', () => {
    open('Primary', 'Primary 1', { visible: false });
    expect(wrapper.find('.promote-modal').exists()).toBe(false);
  });

  it('lists every student by name, all ticked', () => {
    open('Primary', 'Primary 1');

    expect(wrapper.find('.promote-title').text()).toBe('Promote Primary 1');
    expect(tickedNames(wrapper)).toEqual(['Amina Bello', 'Bola Adewale', 'Chidi Okafor']);
    expect(wrapper.find('.promote-count').text()).toBe('3 of 3 ticked');
    expect(confirm(wrapper).text()).toBe('Promote 3 students');
  });

  it('starts on the next class, across sections', () => {
    expect(target(open('Primary', 'Primary 1'))).toBe('Primary 2');
    wrapper.unmount();
    expect(target(open('Nursery', 'Nursery 2'))).toBe('Primary 1');
    wrapper.unmount();
    expect(target(open('Primary', 'Primary 5'))).toBe('JSS-1');
    wrapper.unmount();
    expect(target(open('Secondary', 'JSS-3'))).toBe('SS-1');
  });

  it('offers every class but the one being promoted', () => {
    open('Primary', 'Primary 1');
    const options = wrapper.findAll('.promote-select option').map(o => o.text());

    expect(options).toHaveLength(13);
    expect(options).not.toContain('Primary 1');
  });

  it('starts again with everyone ticked and the next class each time it opens', async () => {
    open('Primary', 'Primary 1');
    await boxes(wrapper)[0].setValue(false);
    await wrapper.findAll('.promote-select option').find(o => o.text() === 'JSS-1').setSelected();
    await wrapper.setProps({ visible: false });
    await wrapper.setProps({ visible: true });

    expect(tickedNames(wrapper)).toHaveLength(3);
    expect(target(wrapper)).toBe('Primary 2');
  });
});

describe('choosing who goes', () => {
  it('leaves out a student who is unticked', async () => {
    open('Primary', 'Primary 1');
    await boxes(wrapper)[1].setValue(false);

    expect(wrapper.find('.promote-count').text()).toBe('2 of 3 ticked');
    expect(confirm(wrapper).text()).toBe('Promote 2 students');
    await confirm(wrapper).trigger('click');

    expect(wrapper.emitted('promote')).toEqual([[[1, 3], { section: 'Primary', class: 'Primary 2' }]]);
  });

  it('sends them to the class picked', async () => {
    open('Primary', 'Primary 1');
    await wrapper.findAll('.promote-select option').find(o => o.text() === 'Primary 3').setSelected();
    await confirm(wrapper).trigger('click');

    expect(wrapper.emitted('promote')[0][1]).toEqual({ section: 'Primary', class: 'Primary 3' });
  });

  it('unticks and ticks everyone with "All students"', async () => {
    open('Primary', 'Primary 1');
    const all = wrapper.find('.promote-all input');

    await all.trigger('change');
    expect(tickedNames(wrapper)).toEqual([]);
    expect(confirm(wrapper).attributes('disabled')).toBeDefined();
    expect(confirm(wrapper).text()).toBe('Promote 0 students');

    await all.trigger('change');
    expect(tickedNames(wrapper)).toHaveLength(3);
    expect(confirm(wrapper).attributes('disabled')).toBeUndefined();
  });

  it('says "1 student" for one', async () => {
    open('Primary', 'Primary 1');
    await boxes(wrapper)[0].setValue(false);
    await boxes(wrapper)[1].setValue(false);

    expect(confirm(wrapper).text()).toBe('Promote 1 student');
  });
});

describe('the last class', () => {
  it('has no class to pick and says the students graduate, and when', () => {
    open('Secondary', 'SS-3');

    expect(wrapper.find('.promote-select').exists()).toBe(false);
    expect(wrapper.find('.promote-graduating').text()).toBe('SS-3 is the last class. The ticked students graduate in 2026/2027 · Third Term.');
    expect(confirm(wrapper).text()).toBe('Graduate 3 students');
  });

  it('sends the ticked students with no class to go to', async () => {
    open('Secondary', 'SS-3');
    await boxes(wrapper)[2].setValue(false);
    await confirm(wrapper).trigger('click');

    expect(wrapper.emitted('promote')).toEqual([[[1, 2], null]]);
  });
});

describe('closing', () => {
  it('cancels from the button, Escape and a click outside, promoting nobody', async () => {
    open('Primary', 'Primary 1');
    await wrapper.find('.btn-cancel').trigger('click');
    await wrapper.find('.promote-modal').trigger('keydown', { key: 'Escape' });
    await wrapper.find('.promote-overlay').trigger('click');

    expect(wrapper.emitted('cancel')).toHaveLength(3);
    expect(wrapper.emitted('promote')).toBeUndefined();
  });
});
