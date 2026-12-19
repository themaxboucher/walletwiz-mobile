import {
  CameraFilled,
  CloseFilled,
  PicFilled,
  ScanFilled,
} from '@mingcute/react-native/core-filled';
import { MAX_RECEIPT_PAGES } from '@walletwiz/validators';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, View } from 'react-native';

import { ErrorBox } from '@/components/feedback';
import { ModalScreen } from '@/components/modal-screen';
import { PhotoThumbnail } from '@/components/photo-thumbnail';
import { PrimaryButton } from '@/components/primary-button';
import { Button } from '@/components/ui/button';
import { Icon, type MingCuteIcon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { askForNotifications } from '@/lib/notifications';
import { shrinkPhoto } from '@/lib/receipt-photos';
import { queueReceipt } from '@/lib/receipt-queue';
import { useThemeColors } from '@/lib/use-theme-colors';

/** Collects the photos of one receipt, then hands them to the upload queue. */
export default function ScanScreen() {
  const { colors } = useThemeColors();
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [problem, setProblem] = useState('');
  const [cameraBlocked, setCameraBlocked] = useState(false);

  const hasPhotos = photoUris.length > 0;
  const pagesLeft = MAX_RECEIPT_PAGES - photoUris.length;
  const isBusy = isAdding || isSubmitting;

  async function takePhoto() {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    setCameraBlocked(!granted);
    if (!granted) haptics.error();
    if (granted) {
      await addPhotos(
        () => ImagePicker.launchCameraAsync({ mediaTypes: ['images'] }),
        'The camera isn’t available. Choose a photo instead.',
      );
    }
  }

  function choosePhotos() {
    return addPhotos(
      () =>
        ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: true,
          orderedSelection: true,
          selectionLimit: pagesLeft,
        }),
      'Those photos couldn’t be opened. Try different ones.',
    );
  }

  async function addPhotos(pick: () => Promise<ImagePicker.ImagePickerResult>, failure: string) {
    setProblem('');
    setCameraBlocked(false);
    setIsAdding(true);
    try {
      const { assets } = await pick();
      for (const { uri } of (assets ?? []).slice(0, pagesLeft)) {
        const smallerUri = await shrinkPhoto(uri);
        setPhotoUris((current) => [...current, smallerUri]);
      }
    } catch {
      setProblem(failure);
      haptics.error();
    }
    setIsAdding(false);
  }

  async function submit() {
    setProblem('');
    setIsSubmitting(true);
    try {
      const id = await queueReceipt(photoUris);
      router.replace({ pathname: '/receipt/[id]', params: { id } });
      askForNotifications(); // To hear when it has been read.
    } catch {
      setProblem('The photos couldn’t be saved. Check that your phone has free space.');
      haptics.error();
      setIsSubmitting(false);
    }
  }

  return (
    <ModalScreen title="Scan receipt">
      <ScrollView className="flex-1" contentContainerClassName="flex-grow gap-5 px-5 py-4">
        {hasPhotos || isAdding ? (
          <>
            <View className="flex-row flex-wrap gap-3">
              {photoUris.map((uri, index) => (
                <View key={uri} className="w-[30%]">
                  <PhotoThumbnail uri={uri} page={index + 1} />
                  <Pressable
                    role="button"
                    accessibilityLabel={`Remove photo ${index + 1}`}
                    hitSlop={10}
                    disabled={isBusy}
                    className="absolute right-1.5 top-1.5 size-7 items-center justify-center rounded-full bg-black/60 active:opacity-60"
                    onPress={() => setPhotoUris(photoUris.filter((other) => other !== uri))}
                  >
                    <Icon as={CloseFilled} size={16} className="text-white" />
                  </Pressable>
                </View>
              ))}
              {isAdding ? (
                <View className="aspect-[3/4] w-[30%] items-center justify-center rounded-xl bg-muted">
                  <ActivityIndicator color={colors.mutedForeground} />
                </View>
              ) : null}
            </View>
            <Text className="text-sm leading-5 text-muted-foreground">
              {pagesLeft > 0
                ? 'Long receipt? Add more photos from top to bottom, overlapping a little.'
                : 'That’s the most photos one receipt can have.'}
            </Text>
          </>
        ) : (
          <View className="flex-1 items-center justify-center gap-4 px-4">
            <View className="size-20 items-center justify-center rounded-full bg-accent">
              <Icon as={ScanFilled} size={36} className="text-accent-foreground" />
            </View>
            <Text className="text-xl font-bold">Snap your receipt</Text>
            <Text className="text-center leading-6 text-muted-foreground">
              Lay it flat in good light and fill the frame. We’ll read the merchant, the total and
              every item.
            </Text>
          </View>
        )}
      </ScrollView>

      <View className="gap-3 px-5">
        {problem ? <ErrorBox message={problem} /> : null}
        {cameraBlocked ? (
          <>
            <ErrorBox message="WalletWiz isn’t allowed to use the camera. You can change that in Settings." />
            <Button variant="ghost" onPress={() => Linking.openSettings()}>
              <Text className="font-semibold text-primary">Open Settings</Text>
            </Button>
          </>
        ) : null}
        {hasPhotos ? (
          <>
            {pagesLeft > 0 ? (
              <View className="flex-row gap-3">
                <SecondaryAction
                  icon={CameraFilled}
                  label="Take another"
                  disabled={isBusy}
                  onPress={takePhoto}
                />
                <SecondaryAction
                  icon={PicFilled}
                  label="Choose more"
                  disabled={isBusy}
                  onPress={choosePhotos}
                />
              </View>
            ) : null}
            <PrimaryButton
              label="Read receipt"
              loading={isSubmitting}
              disabled={isAdding}
              onPress={submit}
            />
          </>
        ) : (
          <>
            <PrimaryButton label="Take photo" disabled={isAdding} onPress={takePhoto} />
            <View className="flex-row">
              <SecondaryAction
                icon={PicFilled}
                label="Choose from photos"
                disabled={isAdding}
                onPress={choosePhotos}
              />
            </View>
          </>
        )}
      </View>
    </ModalScreen>
  );
}

function SecondaryAction({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: MingCuteIcon;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Button variant="secondary" className="h-[50px] flex-1" disabled={disabled} onPress={onPress}>
      <Icon as={icon} size={18} />
      <Text className="text-base font-semibold">{label}</Text>
    </Button>
  );
}
