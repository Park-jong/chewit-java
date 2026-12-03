import { toast } from 'sonner'
import { AppShell } from '@/components/AppShell'
import { PageTitle, StatusNote } from '@/components/page'
import {
  useCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useUpdateCategoryMutation,
} from '@/features/categories/hooks'
import { AddCategoryForm } from '@/features/categories/AddCategoryForm'
import { CategoryRow } from '@/features/categories/CategoryRow'
import type { Category } from '@/features/categories/types'
import { getErrorMessage } from '@/lib/error'

export function CategoriesPage() {
  const categoriesQuery = useCategoriesQuery()
  const createCategory = useCreateCategoryMutation()
  const updateCategory = useUpdateCategoryMutation()
  const deleteCategory = useDeleteCategoryMutation()

  const isMutating = createCategory.isPending || updateCategory.isPending || deleteCategory.isPending

  function handleAdd(name: string, color: string) {
    createCategory.mutate(
      { name, color },
      { onError: (error) => toast.error(getErrorMessage(error, '카테고리 추가에 실패했습니다.')) },
    )
  }

  function handleUpdate(id: number, name: string, color: string) {
    updateCategory.mutate(
      { id, request: { name, color } },
      { onError: (error) => toast.error(getErrorMessage(error, '카테고리 수정에 실패했습니다.')) },
    )
  }

  function handleDelete(category: Category) {
    if (!window.confirm(`'${category.name}' 카테고리를 삭제할까요? 연결된 항목은 카테고리 없음으로 바뀝니다.`)) {
      return
    }
    deleteCategory.mutate(category.id, {
      onError: (error) => toast.error(getErrorMessage(error, '삭제에 실패했습니다.')),
    })
  }

  return (
    <AppShell>
      <PageTitle description="할일·이벤트·체크리스트에 붙여 색으로 구분합니다.">카테고리</PageTitle>

      <AddCategoryForm onAdd={handleAdd} disabled={createCategory.isPending} />

      {categoriesQuery.isPending && <StatusNote>불러오는 중...</StatusNote>}
      {categoriesQuery.isError && <StatusNote tone="error">카테고리를 불러오지 못했습니다.</StatusNote>}
      {categoriesQuery.data?.length === 0 && <StatusNote>카테고리가 없습니다.</StatusNote>}
      {categoriesQuery.data && categoriesQuery.data.length > 0 && (
        <div className="list-group">
          {categoriesQuery.data.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
              disabled={isMutating}
            />
          ))}
        </div>
      )}
    </AppShell>
  )
}
