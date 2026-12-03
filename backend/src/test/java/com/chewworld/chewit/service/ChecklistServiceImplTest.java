package com.chewworld.chewit.service;

import com.chewworld.chewit.dto.CategoryDtos.CategorySummary;
import com.chewworld.chewit.dto.ChecklistDtos.ChecklistResponse;
import com.chewworld.chewit.dto.ChecklistDtos.CreateChecklistItemRequest;
import com.chewworld.chewit.dto.ChecklistDtos.CreateChecklistRequest;
import com.chewworld.chewit.dto.ChecklistDtos.ReorderItemsRequest;
import com.chewworld.chewit.dto.ChecklistDtos.UpdateChecklistItemRequest;
import com.chewworld.chewit.dto.ChecklistDtos.UpdateChecklistRequest;
import com.chewworld.chewit.entity.Category;
import com.chewworld.chewit.entity.Checklist;
import com.chewworld.chewit.entity.ChecklistItem;
import com.chewworld.chewit.entity.User;
import com.chewworld.chewit.exception.ResourceNotFoundException;
import com.chewworld.chewit.repository.ChecklistRepository;
import com.chewworld.chewit.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ChecklistServiceImplTest {

    private static final Long USER_ID = 1L;
    private static final Long CHECKLIST_ID = 1L;

    @Mock
    private ChecklistRepository checklistRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private CategoryService categoryService;

    @InjectMocks
    private ChecklistServiceImpl checklistService;

    private Checklist checklistWithItems(ChecklistItem... items) {
        Checklist checklist = Checklist.builder().id(CHECKLIST_ID).title("체크리스트").items(new ArrayList<>(List.of(items))).build();
        for (ChecklistItem item : items) {
            item.setChecklist(checklist);
        }
        return checklist;
    }

    @Test
    void create_체크리스트를_생성한다() {
        CreateChecklistRequest request = new CreateChecklistRequest("장보기", null);
        when(userRepository.getReferenceById(USER_ID)).thenReturn(User.builder().id(USER_ID).build());

        ChecklistResponse response = checklistService.create(USER_ID, request);

        assertThat(response.title()).isEqualTo("장보기");
        assertThat(response.items()).isEmpty();
    }

    @Test
    void create_categoryId가_있으면_소유한_카테고리를_붙인다() {
        Category category = Category.builder().id(5L).name("장보기").color("#F59E0B").build();
        when(userRepository.getReferenceById(USER_ID)).thenReturn(User.builder().id(USER_ID).build());
        when(categoryService.resolveOwned(USER_ID, 5L)).thenReturn(category);

        ChecklistResponse response = checklistService.create(USER_ID, new CreateChecklistRequest("장보기", 5L));

        assertThat(response.category()).isEqualTo(new CategorySummary(5L, "장보기", "#F59E0B"));
    }

    @Test
    void duplicate_카테고리와_항목을_순서대로_복사하고_모두_미체크로_만든다() {
        Category category = Category.builder().id(5L).name("장보기").color("#F59E0B").build();
        ChecklistItem second = ChecklistItem.builder().id(2L).content("빵").checked(false).sortOrder(7).build();
        ChecklistItem first = ChecklistItem.builder().id(1L).content("우유").checked(true).sortOrder(3).build();
        Checklist source = checklistWithItems(second, first);
        source.setCategory(category);
        when(checklistRepository.findWithDetailsByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(source));
        when(userRepository.getReferenceById(USER_ID)).thenReturn(User.builder().id(USER_ID).build());

        ChecklistResponse response = checklistService.duplicate(USER_ID, CHECKLIST_ID);

        assertThat(response.title()).isEqualTo("체크리스트 (복사본)");
        assertThat(response.category()).isEqualTo(new CategorySummary(5L, "장보기", "#F59E0B"));
        assertThat(response.items()).extracting("content").containsExactly("우유", "빵");
        assertThat(response.items()).extracting("sortOrder").containsExactly(0, 1);
        assertThat(response.items()).extracting("checked").containsExactly(false, false);
        // 원본은 변경되지 않는다
        assertThat(first.isChecked()).isTrue();
        assertThat(source.getTitle()).isEqualTo("체크리스트");
        verify(checklistRepository).save(any(Checklist.class));
    }

    @Test
    void duplicate_제목이_접미사를_붙여_최대_길이에_딱_맞으면_자르지_않는다() {
        String title = "가".repeat(249);
        Checklist source = checklistWithItems();
        source.setTitle(title);
        when(checklistRepository.findWithDetailsByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(source));

        ChecklistResponse response = checklistService.duplicate(USER_ID, CHECKLIST_ID);

        assertThat(response.title()).isEqualTo(title + " (복사본)").hasSize(255);
    }

    @Test
    void duplicate_제목이_최대_길이를_넘게_되면_원_제목을_잘라_255자로_맞춘다() {
        Checklist source = checklistWithItems();
        source.setTitle("가".repeat(255));
        when(checklistRepository.findWithDetailsByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(source));

        ChecklistResponse response = checklistService.duplicate(USER_ID, CHECKLIST_ID);

        assertThat(response.title()).isEqualTo("가".repeat(249) + " (복사본)").hasSize(255);
    }

    @Test
    void duplicate_소유하지_않았거나_없는_체크리스트면_예외() {
        when(checklistRepository.findWithDetailsByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> checklistService.duplicate(USER_ID, CHECKLIST_ID))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void rename_타인의_카테고리면_예외() {
        Checklist checklist = checklistWithItems();
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));
        when(categoryService.resolveOwned(USER_ID, 9L)).thenThrow(new ResourceNotFoundException("카테고리를 찾을 수 없습니다."));

        assertThatThrownBy(() -> checklistService.rename(USER_ID, CHECKLIST_ID, new UpdateChecklistRequest("x", 9L)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void rename_categoryId가_null이면_카테고리를_해제한다() {
        Checklist checklist = checklistWithItems();
        checklist.setCategory(Category.builder().id(5L).name("장보기").color("#F59E0B").build());
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        ChecklistResponse response = checklistService.rename(USER_ID, CHECKLIST_ID, new UpdateChecklistRequest("제목", null));

        assertThat(response.category()).isNull();
        assertThat(checklist.getCategory()).isNull();
    }

    @Test
    void rename_소유한_체크리스트면_제목을_변경한다() {
        Checklist checklist = checklistWithItems();
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        ChecklistResponse response = checklistService.rename(USER_ID, CHECKLIST_ID, new UpdateChecklistRequest("새 제목", null));

        assertThat(response.title()).isEqualTo("새 제목");
    }

    @Test
    void delete_소유한_체크리스트를_삭제한다() {
        Checklist checklist = checklistWithItems();
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        checklistService.delete(USER_ID, CHECKLIST_ID);

        verify(checklistRepository).delete(checklist);
    }

    @Test
    void addItem_기존_최대_sortOrder_다음_값을_부여하고_flush한다() {
        ChecklistItem existing = ChecklistItem.builder().id(1L).content("우유").sortOrder(0).build();
        Checklist checklist = checklistWithItems(existing);
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        ChecklistResponse response = checklistService.addItem(USER_ID, CHECKLIST_ID, new CreateChecklistItemRequest("빵"));

        assertThat(response.items()).hasSize(2);
        assertThat(response.items().get(1).content()).isEqualTo("빵");
        assertThat(response.items().get(1).sortOrder()).isEqualTo(1);
        verify(checklistRepository).flush();
    }

    @Test
    void addItem_중간_항목을_삭제한_뒤에도_sortOrder가_중복되지_않는다() {
        // A0, B1, C2에서 A를 삭제하면 B1, C2만 남는다.
        ChecklistItem b = ChecklistItem.builder().id(2L).content("B").sortOrder(1).build();
        ChecklistItem c = ChecklistItem.builder().id(3L).content("C").sortOrder(2).build();
        Checklist checklist = checklistWithItems(b, c);
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        ChecklistResponse response = checklistService.addItem(USER_ID, CHECKLIST_ID, new CreateChecklistItemRequest("D"));

        assertThat(response.items()).extracting(i -> i.sortOrder()).containsExactly(1, 2, 3);
    }

    @Test
    void addItem_빈_체크리스트면_sortOrder_0을_부여한다() {
        Checklist checklist = checklistWithItems();
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        ChecklistResponse response = checklistService.addItem(USER_ID, CHECKLIST_ID, new CreateChecklistItemRequest("A"));

        assertThat(response.items().get(0).sortOrder()).isZero();
    }

    @Test
    void updateItem_존재하는_항목의_내용을_변경한다() {
        ChecklistItem item = ChecklistItem.builder().id(1L).content("우유").sortOrder(0).build();
        Checklist checklist = checklistWithItems(item);
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        ChecklistResponse response = checklistService.updateItem(USER_ID, CHECKLIST_ID, 1L, new UpdateChecklistItemRequest("두유"));

        assertThat(response.items().get(0).content()).isEqualTo("두유");
    }

    @Test
    void updateItem_존재하지_않는_항목이면_예외() {
        Checklist checklist = checklistWithItems();
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        assertThatThrownBy(() -> checklistService.updateItem(USER_ID, CHECKLIST_ID, 999L, new UpdateChecklistItemRequest("x")))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void toggleItem_체크여부를_반전한다() {
        ChecklistItem item = ChecklistItem.builder().id(1L).content("우유").checked(false).sortOrder(0).build();
        Checklist checklist = checklistWithItems(item);
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        ChecklistResponse response = checklistService.toggleItem(USER_ID, CHECKLIST_ID, 1L);

        assertThat(response.items().get(0).checked()).isTrue();
    }

    @Test
    void deleteItem_목록에서_제거한다() {
        ChecklistItem item = ChecklistItem.builder().id(1L).content("우유").sortOrder(0).build();
        Checklist checklist = checklistWithItems(item);
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        ChecklistResponse response = checklistService.deleteItem(USER_ID, CHECKLIST_ID, 1L);

        assertThat(response.items()).isEmpty();
    }

    @Test
    void reorderItems_주어진_순서대로_sortOrder를_재부여한다() {
        ChecklistItem item1 = ChecklistItem.builder().id(1L).content("A").sortOrder(0).build();
        ChecklistItem item2 = ChecklistItem.builder().id(2L).content("B").sortOrder(1).build();
        Checklist checklist = checklistWithItems(item1, item2);
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        ChecklistResponse response = checklistService.reorderItems(USER_ID, CHECKLIST_ID, new ReorderItemsRequest(List.of(2L, 1L)));

        assertThat(response.items()).extracting("id").containsExactly(2L, 1L);
        assertThat(item1.getSortOrder()).isEqualTo(1);
        assertThat(item2.getSortOrder()).isEqualTo(0);
    }

    @Test
    void reorderItems_존재하지_않는_id가_포함되면_예외() {
        ChecklistItem item1 = ChecklistItem.builder().id(1L).content("A").sortOrder(0).build();
        Checklist checklist = checklistWithItems(item1);
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.of(checklist));

        assertThatThrownBy(() -> checklistService.reorderItems(USER_ID, CHECKLIST_ID, new ReorderItemsRequest(List.of(999L))))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void 소유하지_않은_체크리스트면_예외() {
        when(checklistRepository.findByIdAndUser_Id(CHECKLIST_ID, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> checklistService.rename(USER_ID, CHECKLIST_ID, new UpdateChecklistRequest("x", null)))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
