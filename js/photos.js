/*
  photos.js — gets a photo ready to send with a report

  A phone photo can be 10 MB. The Council only needs to see the problem, so it is
  made smaller here first. That keeps sending quick on mobile data, and it has to
  fit in the database, which takes up to 700 KB.
*/

const LONGEST_SIDE = 1600;
const BIGGEST = 600 * 1024;

// a JPG or PNG file in, a smaller JPG out as a data: link
export async function shrinkPhoto(file) {
  // throws if the file is not really a picture
  const picture = await createImageBitmap(file);
  const canvas = document.createElement("canvas");

  try {
    let side = LONGEST_SIDE;
    // most photos fit the first time. A very detailed one gets smaller until it does
    for (let quality = 0.82; ; quality -= 0.12) {
      if (quality < 0.4) {
        quality = 0.7;
        side = side / 2;
      }
      const scale = Math.min(1, side / Math.max(picture.width, picture.height));
      canvas.width = Math.max(1, Math.round(picture.width * scale));
      canvas.height = Math.max(1, Math.round(picture.height * scale));

      const pen = canvas.getContext("2d");
      // see-through parts of a PNG would come out black
      pen.fillStyle = "#fff";
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(picture, 0, 0, canvas.width, canvas.height);

      // security feature
      // drawing it again also leaves behind what a phone hides inside a photo,
      // like exactly where and when it was taken
      const link = canvas.toDataURL("image/jpeg", quality);
      if (link.length * 0.75 <= BIGGEST) return link;
    }
  } finally {
    picture.close();
  }
}
