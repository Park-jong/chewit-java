package com.chewworld.chewit.entity;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;

class RoutineTest {

    @Test
    void existedOn_생성일_당일부터_true_전날은_false() {
        LocalDate created = LocalDate.of(2026, 3, 5);
        Routine routine = Routine.builder()
                .createdAt(created.atTime(23, 30).atZone(ZoneId.systemDefault()).toInstant())
                .build();

        assertThat(routine.createdLocalDate()).isEqualTo(created);
        assertThat(routine.existedOn(created.minusDays(1))).isFalse();
        assertThat(routine.existedOn(created)).isTrue();
        assertThat(routine.existedOn(created.plusDays(1))).isTrue();
    }

    @Test
    void 생성_시각이_없으면_하한_없음() {
        Routine routine = Routine.builder().build();

        assertThat(routine.createdLocalDate()).isNull();
        assertThat(routine.existedOn(LocalDate.of(1999, 1, 1))).isTrue();
    }
}
