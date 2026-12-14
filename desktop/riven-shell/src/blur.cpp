#include "blur.h"

#include <KWindowEffects>
#include <QQuickWindow>
#include <QRegion>

static QRegion roundedRegion(const QRect &r, int radius)
{
    radius = qMin(radius, qMin(r.width(), r.height()) / 2);
    if (radius <= 0)
        return QRegion(r);
    const int d = radius * 2;
    QRegion reg(r.adjusted(radius, 0, -radius, 0));
    reg += QRegion(r.adjusted(0, radius, 0, -radius));
    reg += QRegion(QRect(r.left(), r.top(), d, d), QRegion::Ellipse);
    reg += QRegion(QRect(r.right() - d + 1, r.top(), d, d), QRegion::Ellipse);
    reg += QRegion(QRect(r.left(), r.bottom() - d + 1, d, d), QRegion::Ellipse);
    reg += QRegion(QRect(r.right() - d + 1, r.bottom() - d + 1, d, d), QRegion::Ellipse);
    return reg;
}

void BlurHelper::setRegions(QQuickWindow *window, const QVariantList &rects, bool enabled)
{
    if (!window)
        return;
    QRegion region;
    for (const QVariant &v : rects) {
        const QVariantMap m = v.toMap();
        const QRect r(qRound(m.value(QStringLiteral("x")).toDouble()), qRound(m.value(QStringLiteral("y")).toDouble()),
                      qRound(m.value(QStringLiteral("width")).toDouble()), qRound(m.value(QStringLiteral("height")).toDouble()));
        if (r.isValid())
            region += roundedRegion(r, qRound(m.value(QStringLiteral("radius")).toDouble()));
    }
    KWindowEffects::enableBlurBehind(window, enabled && !region.isEmpty(), region);
}
