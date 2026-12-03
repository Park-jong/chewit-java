import { useState, type FormEvent } from 'react'
import { TEXT_MAX_LENGTH } from '@/lib/limits'
import { ChevronDown, ChevronRight, Copy, Trash2 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AppShell } from '@/components/AppShell'
import { PageTitle, StatusNote } from '@/components/page'
import {
  useAddChecklistItemMutation,
  useChecklistsQuery,
  useCreateChecklistMutation,
  useDeleteChecklistItemMutation,
  useDeleteChecklistMutation,
  useDuplicateChecklistMutation,
  useRenameChecklistMutation,
  useReorderChecklistItemsMutation,
  useToggleChecklistItemMutation,
} from '@/features/checklists/hooks'
import { AddChecklistForm } from '@/features/checklists/AddChecklistForm'
import { useCategoriesQuery } from '@/features/categories/hooks'
import { CategoryBadge } from '@/features/categories/CategoryBadge'
import { CategorySelect } from '@/features/categories/CategorySelect'
import { AddChecklistItemForm } from '@/features/checklists/AddChecklistItemForm'
import { ChecklistItemRow } from '@/features/checklists/ChecklistItemRow'
import { reorderByDrag } from '@/features/checklists/reorder'
import type { Checklist } from '@/features/checklists/types'
import { getErrorMessage } from '@/lib/error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function ChecklistsPage() {
  const checklistsQuery = useChecklistsQuery()
  const categoriesQuery = useCategoriesQuery()
  const categories = categoriesQuery.data ?? []
  const createChecklist = useCreateChecklistMutation()
  const deleteChecklist = useDeleteChecklistMutation()
  const duplicateChecklist = useDuplicateChecklistMutation()
  const renameChecklist = useRenameChecklistMutation()
  const addItem = useAddChecklistItemMutation()
  const toggleItem = useToggleChecklistItemMutation()
  const deleteItem = useDeleteChecklistItemMutation()
  const reorderItems = useReorderChecklistItemsMutation()

  // 검색 결과 등에서 ?open=<id>로 진입하면 해당 체크리스트를 펼친 상태로 시작한다.
  const [searchParams] = useSearchParams()
  const [expandedId, setExpandedId] = useState<number | null>(() => {
    const openId = Number(searchParams.get('open'))
    return Number.isInteger(openId) && openId > 0 ? openId : null
  })
  const [title, setTitle] = useState<string | null>(null)
  const [draggedChecklistId, setDraggedChecklistId] = useState<number | null>(null)
  const [draggedItemId, setDraggedItemId] = useState<number | null>(null)
  const [dragOverItemId, setDragOverItemId] = useState<number | null>(null)

  const isMutating = createChecklist.isPending || deleteChecklist.isPending || duplicateChecklist.isPending
  const isItemMutating =
    renameChecklist.isPending ||
    addItem.isPending ||
    toggleItem.isPending ||
    deleteItem.isPending ||
    reorderItems.isPending

  function handleAdd(title: string, categoryId: number | null) {
    createChecklist.mutate(
      { title, categoryId },
      { onError: (error) => toast.error(getErrorMessage(error, '체크리스트 추가에 실패했습니다.')) },
    )
  }

  function handleDelete(id: number) {
    deleteChecklist.mutate(id, {
      onError: (error) => toast.error(getErrorMessage(error, '삭제에 실패했습니다.')),
    })
    if (expandedId === id) setExpandedId(null)
  }

  function handleDuplicate(id: number) {
    duplicateChecklist.mutate(id, {
      onSuccess: () => toast.success('체크리스트를 복제했습니다.'),
      onError: (error) => toast.error(getErrorMessage(error, '복제에 실패했습니다.')),
    })
  }

  function handleToggleExpand(id: number) {
    setExpandedId((prev) => (prev === id ? null : id))
    setTitle(null)
  }

  function handleRenameSubmit(event: FormEvent, checklist: Checklist) {
    event.preventDefault()
    if (title === null) return
    const trimmed = title.trim()
    if (!trimmed) return
    if (trimmed === checklist.title) {
      setTitle(null)
      return
    }
    renameChecklist.mutate(
      { id: checklist.id, request: { title: trimmed, categoryId: checklist.category?.id ?? null } },
      {
        onSuccess: () => setTitle(null),
        onError: (error) => toast.error(getErrorMessage(error, '이름 변경에 실패했습니다.')),
      },
    )
  }

  function handleChangeCategory(checklist: Checklist, categoryId: number | null) {
    renameChecklist.mutate(
      { id: checklist.id, request: { title: checklist.title, categoryId } },
      { onError: (error) => toast.error(getErrorMessage(error, '카테고리 변경에 실패했습니다.')) },
    )
  }

  function handleAddItem(checklistId: number, content: string) {
    addItem.mutate(
      { checklistId, request: { content } },
      { onError: (error) => toast.error(getErrorMessage(error, '항목 추가에 실패했습니다.')) },
    )
  }

  function handleToggle(checklistId: number, itemId: number) {
    toggleItem.mutate(
      { checklistId, itemId },
      { onError: (error) => toast.error(getErrorMessage(error, '상태 변경에 실패했습니다.')) },
    )
  }

  function handleDeleteItem(checklistId: number, itemId: number) {
    deleteItem.mutate(
      { checklistId, itemId },
      { onError: (error) => toast.error(getErrorMessage(error, '삭제에 실패했습니다.')) },
    )
  }

  function handleMove(checklist: Checklist, itemId: number, direction: 'up' | 'down') {
    const items = checklist.items
    const index = items.findIndex((item) => item.id === itemId)
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (index === -1 || targetIndex < 0 || targetIndex >= items.length) return

    const reordered = [...items]
    ;[reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]]
    reorderItems.mutate(
      { checklistId: checklist.id, request: { itemIds: reordered.map((item) => item.id) } },
      { onError: (error) => toast.error(getErrorMessage(error, '순서 변경에 실패했습니다.')) },
    )
  }

  function handleItemDragStart(checklistId: number, itemId: number) {
    setDraggedChecklistId(checklistId)
    setDraggedItemId(itemId)
  }

  function handleItemDragOver(checklistId: number, itemId: number) {
    if (checklistId !== draggedChecklistId) return
    setDragOverItemId(itemId)
  }

  function handleItemDragEnd() {
    setDraggedChecklistId(null)
    setDraggedItemId(null)
    setDragOverItemId(null)
  }

  function handleItemDrop(checklist: Checklist, targetItemId: number) {
    const sourceItemId = draggedItemId
    handleItemDragEnd()
    if (sourceItemId === null) return

    // 같은 항목 드롭은 reorderByDrag가 null을 반환해 API 호출 없이 종료된다.
    const itemIds = reorderByDrag(checklist.items, sourceItemId, targetItemId)
    if (itemIds === null) return

    reorderItems.mutate(
      { checklistId: checklist.id, request: { itemIds } },
      { onError: (error) => toast.error(getErrorMessage(error, '순서 변경에 실패했습니다.')) },
    )
  }

  return (
    <AppShell>
      <PageTitle description="여행 준비물, 장보기 목록처럼 반복해서 쓰는 목록을 모아 둡니다.">체크리스트</PageTitle>

      <AddChecklistForm onAdd={handleAdd} categories={categories} disabled={createChecklist.isPending} />

      {checklistsQuery.isPending && <StatusNote>불러오는 중...</StatusNote>}
      {checklistsQuery.isError && <StatusNote tone="error">체크리스트를 불러오지 못했습니다.</StatusNote>}
      {checklistsQuery.data?.length === 0 && (
        <StatusNote>체크리스트가 없습니다. 위에서 첫 목록을 만들어 보세요.</StatusNote>
      )}
      {checklistsQuery.data && checklistsQuery.data.length > 0 && (
      <div className="list-group">
        {checklistsQuery.data.map((checklist) => {
          const doneCount = checklist.items.filter((item) => item.checked).length
          const isExpanded = expandedId === checklist.id
          return (
            <div key={checklist.id}>
              <div className="flex items-center gap-2 py-3 pr-2 pl-3">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  onClick={() => handleToggleExpand(checklist.id)}
                  aria-expanded={isExpanded}
                >
                  {isExpanded ? (
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate font-medium">{checklist.title}</span>
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                        {doneCount}/{checklist.items.length} 완료
                      </span>
                      <CategoryBadge category={checklist.category} />
                    </span>
                  </span>
                  {checklist.items.length > 0 && (
                    <span
                      aria-hidden="true"
                      className="hidden h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-muted sm:block"
                    >
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${(doneCount / checklist.items.length) * 100}%` }}
                      />
                    </span>
                  )}
                </button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground"
                  disabled={isMutating}
                  onClick={() => handleDuplicate(checklist.id)}
                  aria-label="복제"
                  title="복제"
                >
                  <Copy className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground"
                  disabled={isMutating}
                  onClick={() => handleDelete(checklist.id)}
                  aria-label="삭제"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>

              {isExpanded && (
                <div className="flex flex-col gap-3 border-t bg-accent/40 p-4">
                  <div className="flex flex-wrap gap-2">
                  <form onSubmit={(event) => handleRenameSubmit(event, checklist)} className="flex min-w-0 flex-1 basis-64 gap-2">
                    <Input
                      value={title ?? checklist.title}
                      maxLength={TEXT_MAX_LENGTH}
                      onChange={(event) => setTitle(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') setTitle(null)
                      }}
                      disabled={renameChecklist.isPending}
                    />
                    <Button type="submit" variant="outline" disabled={renameChecklist.isPending}>
                      이름 변경
                    </Button>
                  </form>

                  <CategorySelect
                    categories={categories}
                    value={checklist.category?.id ?? null}
                    onChange={(categoryId) => handleChangeCategory(checklist, categoryId)}
                    disabled={renameChecklist.isPending}
                  />
                  </div>

                  <AddChecklistItemForm
                    onAdd={(content) => handleAddItem(checklist.id, content)}
                    disabled={addItem.isPending}
                  />

                  {checklist.items.length === 0 ? (
                    <StatusNote>항목이 없습니다.</StatusNote>
                  ) : (
                  <div className="list-group">
                    {checklist.items.map((item, index) => (
                      <ChecklistItemRow
                        key={item.id}
                        item={item}
                        isFirst={index === 0}
                        isLast={index === checklist.items.length - 1}
                        isDragging={draggedItemId === item.id}
                        isDragOver={dragOverItemId === item.id && draggedItemId !== item.id}
                        onToggle={(itemId) => handleToggle(checklist.id, itemId)}
                        onDelete={(itemId) => handleDeleteItem(checklist.id, itemId)}
                        onMoveUp={(itemId) => handleMove(checklist, itemId, 'up')}
                        onMoveDown={(itemId) => handleMove(checklist, itemId, 'down')}
                        onDragStart={(itemId) => handleItemDragStart(checklist.id, itemId)}
                        onDragOverItem={(itemId) => handleItemDragOver(checklist.id, itemId)}
                        onDrop={(itemId) => handleItemDrop(checklist, itemId)}
                        onDragEnd={handleItemDragEnd}
                        disabled={isItemMutating}
                      />
                    ))}
                  </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
      )}
    </AppShell>
  )
}
