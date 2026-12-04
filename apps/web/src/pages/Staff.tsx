import { useRef, useState } from 'react';
import { useStaff, useInviteStaff, useUpdateStaff } from '@/hooks/useStaff';
import type { StaffMember } from '@/hooks/useStaff';
import { useBusiness } from '@/hooks/useBusiness';
import { useBillingState } from '@/hooks/useBilling';
import { canAccessBilling } from '@/hooks/useAuth';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { Avatar, Btn, Chip, Icon } from '@/components/ember/kit';
import { ago } from '@/components/messages/ConversationList';
import { formatPhone } from '@/lib/utils';
import '@/styles/ember/team.css';

type Role = 'MANAGER' | 'OPERATIONS' | 'DELIVERY';

/**
 * Who can do what.
 *
 * Choosing wrongly here is how a delivery rider ends up able to see revenue,
 * so each role states what it grants, and the full scope of the one picked is
 * spelled out under the choice before the invite goes.
 */
const ROLES: { value: Role; label: string; short: string; scope: string }[] = [
  { value: 'MANAGER', label: 'Manager', short: 'Almost all', scope: 'Everything except billing.' },
  { value: 'OPERATIONS', label: 'Operations', short: 'Orders, stock', scope: 'Orders, products, payments, customers.' },
  { value: 'DELIVERY', label: 'Delivery', short: 'Own drops', scope: 'Only their own orders. No money.' },
];

const EMPTY_FORM = { name: '', phone: '', role: 'OPERATIONS' as Role };

/**
 * The number as typed after the +233 shown in the field, in a form the API's
 * Ghana normaliser accepts: a leading trunk 0 is dropped, a full 233 number is kept.
 */
export function invitePhone(typed: string): string {
  const digits = typed.replace(/\D/g, '');
  if (digits.startsWith('233') && digits.length === 12) return '+' + digits;
  return '+233' + digits.replace(/^0/, '');
}

export default function StaffPage(): React.JSX.Element {
  const [form, setForm] = useState(EMPTY_FORM);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const { data: staff, isLoading, isError, refetch } = useStaff();
  const { data: business } = useBusiness();
  const invite = useInviteStaff();
  const updateStaff = useUpdateStaff();
  const [pendingId, setPendingId] = useState<string | null>(null);

  /**
   * Turns a staff member's access on or off.
   *
   * Confirmed on the way out only. Re-enabling someone is not a destructive
   * act and does not need a second thought; cutting off the person who is
   * meant to be packing today's orders does. It takes effect immediately: the
   * API deletes their sessions and bumps a revocation epoch, so even a token
   * issued a minute ago stops working.
   */
  function toggleActive(member: StaffMember): void {
    if (
      member.active &&
      !window.confirm(
        `Disable ${member.name}?\n\nThey will be signed out immediately and will not be able to sign in again. Everything they have already done stays in the activity log. You can re-enable them at any time.`,
      )
    ) {
      return;
    }
    setPendingId(member.id);
    updateStaff.mutate(
      { id: member.id, data: { active: !member.active } },
      { onSettled: () => setPendingId(null) },
    );
  }

  const canInvite = form.name.trim().length > 0 && form.phone.replace(/\D/g, '').length >= 9;

  function handleInvite(event: React.FormEvent): void {
    event.preventDefault();
    if (!canInvite || invite.isPending) return;
    invite.mutate({ ...form, phone: invitePhone(form.phone) }, {
      onSuccess: () => {
        setSentTo(form.name.trim());
        setForm(EMPTY_FORM);
      },
    });
  }

  const picked = ROLES.find((role) => role.value === form.role)!;

  return (
    <div className="em-page em-team">
      <div className="em-top">
        <h1>Team</h1>
        {staff && <span className="cnt mono">{staff.length + 1} {staff.length === 0 ? 'PERSON' : 'PEOPLE'}</span>}
        <div className="acts">
          <Btn kind="ink" sm icon="plus" onClick={() => nameRef.current?.focus()}>Invite someone</Btn>
        </div>
      </div>

      <div className="tw">
        <div className="shellc">
          <div className="card list">
            <div className="seats">
              <span className="h3">Staff</span>
              {canAccessBilling() && <Seats />}
            </div>
            {isLoading && <SkeletonRows count={4} />}
            {isError && <p className="msg" role="alert"><b>The team could not load.</b><button type="button" style={{ textDecoration: 'underline' }} onClick={() => void refetch()}>Try again</button></p>}
            {staff && (
              <div className="scroll">
                <table>
                  <thead><tr><th>Person</th><th>Role</th><th className="hide-sm">Can see</th><th className="hide-sm">Last active</th><th><span className="sr-only">Access</span></th></tr></thead>
                  <tbody>
                    {business && (
                      <tr>
                        <td><div className="who"><Avatar name={business.ownerName || 'Owner'} size={36} /><div><b>{business.ownerName || 'Owner'}</b><small className="mono">{formatPhone(business.phone)}</small></div></div></td>
                        <td><Chip tone="proc">Owner</Chip></td>
                        <td className="see hide-sm">Everything</td>
                        <td className="when mono hide-sm" />
                        <td />
                      </tr>
                    )}
                    {staff.map((member) => (
                      <tr key={member.id} className={member.active ? undefined : 'off'}>
                        <td><div className="who"><Avatar name={member.name} size={36} /><div><b>{member.name}</b><small className="mono">{formatPhone(member.phone)}</small></div></div></td>
                        <td><Chip tone={member.active ? 'done' : 'canc'}>{ROLES.find((r) => r.value === member.role)?.label ?? member.role}</Chip></td>
                        <td className="see hide-sm">{member.active ? ROLES.find((r) => r.value === member.role)?.scope.replace(/\.$/, '') : 'Disabled'}</td>
                        <td className="when mono hide-sm">{!member.inviteAcceptedAt ? 'Invited' : member.lastLoginAt ? `${ago(member.lastLoginAt)} ago` : 'Not yet'}</td>
                        <td className="r">
                          <button type="button" className={member.active ? 'act out' : 'act'} disabled={updateStaff.isPending && pendingId === member.id}
                            onClick={() => toggleActive(member)}>
                            {member.active ? 'Disable' : 'Re-enable'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {staff.length === 0 && <p className="msg"><b>Just you so far</b>Give each person only what they need.</p>}
              </div>
            )}
            {updateStaff.isError && <p className="err" role="alert">{updateStaff.error.message}</p>}
          </div>
        </div>

        <div className="inv" id="invite">
          <form className="card" onSubmit={handleInvite}>
            <h2>Invite a staff member</h2>
            <p className="mu lead">They get a text with a code and sign in with their phone. No email or password to remember.</p>
            <label className="f">
              <span className="lb">Their name</span>
              <span className="in"><input ref={nameRef} value={form.name} placeholder="Akosua Mensah" autoComplete="off"
                onChange={(e) => { setSentTo(null); setForm({ ...form, name: e.target.value }); }} /></span>
            </label>
            <label className="f">
              <span className="lb">Their phone number</span>
              <span className="in"><span className="cc">+233</span><input className="mono" type="tel" inputMode="tel" value={form.phone}
                placeholder="24 771 3011" autoComplete="off" onChange={(e) => setForm({ ...form, phone: e.target.value })} /></span>
            </label>
            <fieldset className="f">
              <legend className="lb">Role</legend>
              <div className="roles">
                {ROLES.map((role) => (
                  <label key={role.value}>
                    <input type="radio" name="role" value={role.value} checked={form.role === role.value}
                      onChange={() => setForm({ ...form, role: role.value })} />
                    {role.label}<small>{role.short}</small>
                  </label>
                ))}
              </div>
              <p className="scope">{picked.label}: {picked.scope}</p>
            </fieldset>
            <div className="how"><Icon name="lock" size={16} /><span>Only the owner can see payouts, plan and billing.</span></div>
            {invite.isError && <p className="err" role="alert" style={{ padding: 0, marginTop: 12 }}>{invite.error.message}</p>}
            {sentTo && <p className="sent" role="status">Invite sent to {sentTo}.</p>}
            <div className="send">
              <Btn kind="sig" icon="send" full type="submit" disabled={!canInvite || invite.isPending}>
                {invite.isPending ? 'Sending…' : 'Send invite'}
              </Btn>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function Seats(): React.JSX.Element | null {
  const { data } = useBillingState();
  if (!data) return null;
  const { used, limit } = data.usage.staff;
  if (limit === null) return <span className="mu">{used} seats on {data.planLabel}</span>;
  return (
    <>
      <span className="mu">{used} of {limit} seats on {data.planLabel}</span>
      <div className="meter" role="meter" aria-label="Staff seats used" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used}>
        <i style={{ width: `${Math.min(100, (used / Math.max(limit, 1)) * 100)}%` }} />
      </div>
    </>
  );
}
