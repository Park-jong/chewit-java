import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface NavItem {
  to: string
  label: string
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: '오늘' },
  { to: '/events', label: '이벤트' },
  { to: '/checklists', label: '체크리스트' },
  { to: '/stats', label: '통계' },
  { to: '/calendar', label: '캘린더' },
  { to: '/categories', label: '카테고리' },
  { to: '/search', label: '검색' },
]

export function NavBar() {
  const { pathname } = useLocation()
  const tabListRef = useRef<HTMLDivElement>(null)

  // 좁은 폭에서 활성 탭이 스크롤 영역 밖에 있으면 탭 영역 안으로 가져온다. block: 'nearest'라 세로로는 움직이지 않는다.
  useEffect(() => {
    const activeTab = tabListRef.current?.querySelector('[aria-current="page"]')
    if (activeTab && typeof activeTab.scrollIntoView === 'function') {
      activeTab.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'auto' })
    }
  }, [pathname])

  return (
    <nav aria-label="주요 화면" className="border-b border-border">
      {/* 좁은 폭에서는 탭 목록만 가로로 스크롤한다. 현재 탭은 형광펜으로 표시한다. */}
      <div ref={tabListRef} className="-mx-2.5 flex overflow-x-auto [scrollbar-width:none]">
        {NAV_ITEMS.map((item) => {
          const isActive = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to)
          // 형광펜이 글자 높이에만 그어지도록 바깥 여백은 padding이 아니라 margin으로 둔다.
          const base = 'mx-2.5 mt-1.5 mb-2.5 shrink-0 rounded-sm text-[0.9375rem] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

          return isActive ? (
            <span key={item.to} aria-current="page" className={`${base} marker font-semibold text-foreground`}>
              {item.label}
            </span>
          ) : (
            <Link
              key={item.to}
              to={item.to}
              className={`${base} text-muted-foreground transition-colors hover:text-foreground`}
            >
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
