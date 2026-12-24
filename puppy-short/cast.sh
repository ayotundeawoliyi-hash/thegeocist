# rebuilds the puppy cast with a bold near-black line. bash puppy-short/cast.sh OUTDIR (full path)
cd "$(dirname "$0")/../road-short/chars"; export PUPINK="#19131c" PUPLINE=0.95 PYTHONDONTWRITEBYTECODE=1
python3 road_puppet.py $1 puppy_cast alfie,ruth,nightb,captain,salt | tail -1; python3 road_puppet.py $1 puppy_cast stoker,nell,docker | tail -1; python3 puppy_kids.py $1; python3 qc_faces.py $1 captain salt stoker alfie ruth nell docker alfien tom may
mkdir -p "${TMPDIR:-/tmp}/papa"; python3 papa_photo.py "${TMPDIR:-/tmp}/papa" $1/papa_photo.png   # Alfie's photograph of his father
