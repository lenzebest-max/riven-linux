#pragma once
// Background blur behind shell surfaces via KWin's org_kde_kwin_blur
// (KWindowEffects). KWin draws the blur; with blur off or in performance mode
// the shell falls back to an opaque surface colour instead.
#include <QObject>
#include <QRectF>

class QQuickWindow;

class BlurHelper : public QObject {
    Q_OBJECT
public:
    using QObject::QObject;
    // rects: list of {x,y,width,height,radius} in window coordinates.
    Q_INVOKABLE void setRegions(QQuickWindow *window, const QVariantList &rects, bool enabled);
};
