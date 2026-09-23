"""Public-demo safeguards.

The demo admin login is published, so anything visitors submit is visible to
other visitors. In demo mode we keep submissions short-lived and never leave the
demo admin active once demo mode is switched off.
"""
from datetime import datetime, timedelta, timezone

from models import Lead, Order, User, db


def _utc_naive_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def purge_demo_submissions(config, everything=False):
    """Delete leads and orders older than DEMO_RETENTION_HOURS (or all of them). Demo mode only."""
    if not config.get("DEMO_MODE"):
        return 0
    lead_query, order_query = Lead.query, Order.query
    if not everything:
        cutoff = _utc_naive_now() - timedelta(hours=config["DEMO_RETENTION_HOURS"])
        lead_query = lead_query.filter(Lead.created_at < cutoff)
        order_query = order_query.filter(Order.created_at < cutoff)
    removed = lead_query.delete(synchronize_session=False) + order_query.delete(synchronize_session=False)
    db.session.commit()
    return removed


def revoke_demo_admin(phone, password):
    """Outside demo mode, strip admin rights from an account still using the published demo password."""
    user = User.query.filter_by(phone=phone, is_admin=True).first()
    if user and user.check_password(password):
        user.is_admin = False
        user.set_password(None)
        return True
    return False
