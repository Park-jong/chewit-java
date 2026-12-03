package com.chewworld.chewit.dto;

import com.chewworld.chewit.dto.CategoryDtos.CategorySummary;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public class ChecklistDtos {

    private ChecklistDtos() {
    }

    public record CreateChecklistRequest(
            @NotBlank @Size(max = 255) String title,
            Long categoryId
    ) {
    }

    public record UpdateChecklistRequest(
            @NotBlank @Size(max = 255) String title,
            // PATCH는 전체 교체: categoryId가 null이면 카테고리를 해제한다
            Long categoryId
    ) {
    }

    public record CreateChecklistItemRequest(
            @NotBlank @Size(max = 255) String content
    ) {
    }

    public record UpdateChecklistItemRequest(
            @NotBlank @Size(max = 255) String content
    ) {
    }

    public record ReorderItemsRequest(
            @NotEmpty List<Long> itemIds
    ) {
    }

    public record ChecklistItemResponse(
            Long id,
            String content,
            boolean checked,
            int sortOrder
    ) {
    }

    public record ChecklistResponse(
            Long id,
            String title,
            List<ChecklistItemResponse> items,
            Instant createdAt,
            CategorySummary category
    ) {
    }
}
