<script setup lang="ts">
  const props = defineProps<{
    images: string[]
    authorName: string
  }>()

  const emit = defineEmits<{
    open: [index: number]
  }>()
</script>

<template>
  <div v-if="props.images.length" class="media-frame">
    <div class="post-images" :class="`image-count-${Math.min(props.images.length, 4)}`">
      <button
        v-for="(image, index) in props.images.slice(0, 4)"
        :key="index"
        class="post-image"
        type="button"
        :aria-label="`Open ${props.authorName} post image ${index + 1}`"
        @click="emit('open', index)"
      >
        <img :src="image" :alt="`${props.authorName} post image ${index + 1}`" />
      </button>
    </div>
  </div>
</template>

<style scoped>
  /*
   * Outer media area stays visibly inside the post.
   */
  .media-frame {
    width: 100%;

    overflow: hidden;

    box-sizing: border-box;

    border: 1px solid #e1e1e1;
    border-radius: 8px;

    background: white;
  }

  .post-images {
    width: 100%;

    display: grid;

    gap: 2px;

    background: #ececec;
  }

  .post-image {
    min-width: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    overflow: hidden;

    padding: 0;

    border: 0;

    background: white;

    cursor: pointer;
  }

  .post-image:hover {
    background: #fafafa;
  }

  /*
   * Important:
   * keep the ENTIRE original picture visible.
   *
   * Tall photo = white space left/right.
   * Wide photo = white space above/below.
   */
  .post-image img {
    width: 100%;
    height: 100%;

    display: block;

    object-fit: contain;

    background: white;
  }

  /* -------------------------------------------------------------- */
  /* ONE IMAGE                                                      */
  /* -------------------------------------------------------------- */

  .image-count-1 {
    grid-template-columns: 1fr;
  }

  .image-count-1 .post-image {
    width: 100%;

    min-height: 260px;
    max-height: 650px;
  }

  .image-count-1 .post-image img {
    width: 100%;
    height: auto;

    max-height: 650px;

    object-fit: contain;
  }

  /* -------------------------------------------------------------- */
  /* TWO IMAGES                                                     */
  /* -------------------------------------------------------------- */

  .image-count-2 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .image-count-2 .post-image {
    height: 380px;
  }

  /* -------------------------------------------------------------- */
  /* THREE IMAGES                                                   */
  /* -------------------------------------------------------------- */

  .image-count-3 {
    grid-template-columns: 1.35fr 1fr;
    grid-template-rows: 210px 210px;
  }

  .image-count-3 .post-image:first-child {
    grid-row: 1 / 3;
  }

  /* -------------------------------------------------------------- */
  /* FOUR IMAGES                                                    */
  /* -------------------------------------------------------------- */

  .image-count-4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: repeat(2, 260px);
  }

  @media (max-width: 700px) {
    .image-count-1 .post-image {
      min-height: 200px;
      max-height: 520px;
    }

    .image-count-1 .post-image img {
      max-height: 520px;
    }

    .image-count-2 .post-image {
      height: 250px;
    }

    .image-count-3 {
      grid-template-rows: 150px 150px;
    }

    .image-count-4 {
      grid-template-rows: repeat(2, 190px);
    }
  }
</style>
