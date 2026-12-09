<script setup lang="ts">
  import { authClient } from '../utils/auth-client'

  import AppShell from '~/components/layout/AppShell.vue'
  import ProfileHeader from '~/components/profile/ProfileHeader.vue'
  import ProfileDetails from '~/components/profile/ProfileDetails.vue'
  import ProfileEditForm from '~/components/profile/ProfileEditForm.vue'
  import ProfileProjects from '~/components/profile/ProfileProjects.vue'
  import ProfileContactModal from '~/components/profile/ProfileContactModal.vue'
  import ProfileProjectModal from '~/components/profile/ProfileProjectModal.vue'
  import ProfilePhotoEditorModal from '~/components/profile/ProfilePhotoEditorModal.vue'
  import ProfileAvatarModal from '~/components/profile/ProfileAvatarModal.vue'

  import type { ProfileProject, ProfileResponse, ProfileUpdate } from '../../shared/profile'

  type PhotoSavePayload = {
    avatar: File
    original: File | null
  }

  const toast = useToast()

  const profile = ref<ProfileResponse | null>(null)

  const pending = ref(true)

  const errorMessage = ref('')

  const isEditing = ref(false)

  const isSaving = ref(false)

  const contactOpen = ref(false)

  const photoEditorOpen = ref(false)

  const avatarPreviewOpen = ref(false)

  const isSavingPhoto = ref(false)

  const selectedProject = ref<ProfileProject | null>(null)

  async function loadProfile() {
    pending.value = true
    errorMessage.value = ''

    try {
      profile.value = await $fetch<ProfileResponse>('/api/profile')
    } catch (error) {
      console.error('Unable to load profile:', error)

      errorMessage.value = error instanceof Error ? error.message : 'Unable to load the profile.'
    } finally {
      pending.value = false
    }
  }

  async function logout() {
    await authClient.signOut()

    await navigateTo('/login', {
      external: true,
    })
  }

  async function saveProfile(data: ProfileUpdate) {
    if (!profile.value || isSaving.value) {
      return
    }

    isSaving.value = true

    try {
      const existingProjects = profile.value.projects ?? []

      const updated = await $fetch<ProfileResponse>('/api/profile', {
        method: 'PUT',
        body: data,
      })

      profile.value = {
        ...profile.value,
        ...updated,

        projects: updated.projects ?? existingProjects,
      }

      isEditing.value = false

      toast.add({
        title: 'Profile saved',
        description: 'Your profile was updated successfully.',
        color: 'success',
      })
    } catch {
      toast.add({
        title: 'Unable to save profile',
        description: 'Your changes were not saved. Please try again.',
        color: 'error',
      })
    } finally {
      isSaving.value = false
    }
  }

  async function saveProfilePhoto(payload: PhotoSavePayload) {
    if (!profile.value || isSavingPhoto.value) {
      return
    }

    isSavingPhoto.value = true

    try {
      const formData = new FormData()

      formData.append('avatar', payload.avatar)

      if (payload.original) {
        formData.append('original', payload.original)
      }

      const uploaded = await $fetch<{
        imageUrl: string | null
        originalImageUrl: string | null
      }>('/api/users/upload', {
        method: 'POST',
        body: formData,
      })

      const cacheVersion = Date.now()

      profile.value.imageUrl = uploaded.imageUrl ? `${uploaded.imageUrl}?v=${cacheVersion}` : null

      profile.value.originalImageUrl = uploaded.originalImageUrl
        ? `${uploaded.originalImageUrl}?v=${cacheVersion}`
        : null

      photoEditorOpen.value = false

      toast.add({
        title: 'Profile photo updated',
        description: 'Your new profile photo is now live.',
        color: 'success',
      })
    } catch {
      toast.add({
        title: 'Unable to save profile photo',
        description: 'Your profile picture could not be updated. Please try again.',
        color: 'error',
      })
    } finally {
      isSavingPhoto.value = false
    }
  }

  async function removeProfilePhoto() {
    if (!profile.value || isSavingPhoto.value) {
      return
    }

    isSavingPhoto.value = true

    try {
      await $fetch('/api/users/profile-photo', {
        method: 'DELETE',
      })

      profile.value.imageUrl = null
      profile.value.originalImageUrl = null

      photoEditorOpen.value = false

      toast.add({
        title: 'Profile photo removed',
        description: 'Your profile photo was removed.',
        color: 'success',
      })
    } catch {
      toast.add({
        title: 'Unable to remove profile photo',
        description: 'Your profile photo could not be removed. Please try again.',
        color: 'error',
      })
    } finally {
      isSavingPhoto.value = false
    }
  }

  onMounted(loadProfile)
</script>

<template>
  <main class="profile-page">
    <AppShell>
      <div class="profile-page-content">
        <nav class="page-actions">
          <UButton color="error" variant="soft" label="Logout" @click="logout" />
        </nav>

        <div v-if="pending" class="loading-card">
          <div class="flex items-center gap-8">
            <USkeleton class="h-36 w-36 rounded-full" />

            <div class="w-full space-y-4">
              <USkeleton class="h-10 w-64" />
              <USkeleton class="h-6 w-40" />
              <USkeleton class="h-5 w-full" />
            </div>
          </div>
        </div>

        <section v-else-if="errorMessage" class="error-card" aria-label="Profile load error">
          <h2>Unable to load profile</h2>

          <p>
            {{ errorMessage }}
          </p>

          <button type="button" class="retry-button" @click="loadProfile">Retry profile</button>
        </section>

        <article v-else-if="profile" class="profile-card">
          <ProfileHeader
            :profile="profile"
            :is-editing="isEditing"
            @contact="contactOpen = true"
            @edit="isEditing = true"
            @edit-photo="photoEditorOpen = true"
            @preview-photo="avatarPreviewOpen = true"
          />

          <template v-if="!isEditing">
            <ProfileDetails :profile="profile" />

            <ProfileProjects
              v-if="profile.isEpicsStudent"
              :projects="profile.projects ?? []"
              @select="selectedProject = $event"
            />
          </template>

          <ProfileEditForm
            v-else
            :profile="profile"
            :is-saving="isSaving"
            @cancel="isEditing = false"
            @save="saveProfile"
          />
        </article>
      </div>
    </AppShell>

    <ProfileContactModal
      v-if="profile && contactOpen"
      :profile="profile"
      @close="contactOpen = false"
    />

    <ProfileProjectModal
      v-if="selectedProject"
      :project="selectedProject"
      @close="selectedProject = null"
    />

    <ProfileAvatarModal
      v-if="profile && avatarPreviewOpen"
      :name="profile.name"
      :image-url="profile.imageUrl"
      @close="avatarPreviewOpen = false"
    />

    <ProfilePhotoEditorModal
      v-if="profile && photoEditorOpen"
      :current-image-url="profile.originalImageUrl ?? profile.imageUrl"
      @close="photoEditorOpen = false"
      @save="saveProfilePhoto"
      @remove="removeProfilePhoto"
    />
  </main>
</template>

<style scoped>
  @import url('https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;500;600;700&display=swap');

  .profile-page {
    min-height: 100vh;

    background: #ffffff;
    color: #17211d;

    font-family: 'Public Sans', sans-serif;
  }

  .profile-page-content {
    width: 100%;
    max-width: 960px;

    margin-right: auto;
    margin-left: auto;

    padding-top: 28px;
    padding-bottom: 48px;
  }

  .page-actions {
    display: flex;

    justify-content: flex-end;

    margin-bottom: 24px;
  }

  .profile-card {
    width: 100%;

    overflow: hidden;

    border: 1px solid #1f2925;
    border-radius: 25px;

    background: #ffffff;
  }

  .loading-card,
  .error-card {
    width: 100%;

    padding: 48px;

    border: 1px solid #d9dfdc;
    border-radius: 25px;

    background: #ffffff;
  }

  .error-card h2 {
    margin: 0 0 8px;
  }

  .error-card p {
    color: #65716b;
  }

  .retry-button {
    margin-top: 14px;

    padding: 10px 16px;

    border: 0;
    border-radius: 10px;

    background: #154734;

    color: #ffffff;

    cursor: pointer;

    font-weight: 700;
  }

  :global(html),
  :global(body),
  :global(#__nuxt) {
    min-height: 100%;

    margin: 0;

    background: #ffffff;
  }

  @media (max-width: 760px) {
    .profile-page-content {
      padding-top: 16px;
      padding-bottom: 88px;
    }

    .page-actions {
      margin-bottom: 14px;
    }

    .profile-card {
      border-radius: 16px;
    }

    .loading-card,
    .error-card {
      padding: 26px 20px;

      border-radius: 16px;
    }
  }
</style>
